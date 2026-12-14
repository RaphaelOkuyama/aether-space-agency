/**
 * Procedural planet maps. Each entry is the body of `vec4 surface(vec3 p, float lat, float lon)`,
 * evaluated once into an equirectangular texture: rgb is sRGB albedo, alpha is height.
 */

const MERCURY = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  float broad = fbm(p * 1.7 + 4.0, 5);
  float fine = fbm(p * 14.0, 5);
  float h = craters(p, 1.9, 0.5) * 0.55 + craters(p, 4.3, 0.6) * 0.42 + craters(p, 9.0, 0.62) * 0.27
          + craters(p, 19.0, 0.66) * 0.16 + craters(p, 41.0, 0.7) * 0.1;
  float tone = 0.47 + broad * 0.28 + fine * 0.12 + h * 0.1;
  // Young impacts throw bright rays across older ground.
  float rays = 0.0;
  for (int i = 0; i < 9; i++) {
    vec3 c = normalize(hash3(vec3(float(i) * 3.0 + 2.0, 7.0, 1.0)) * 2.0 - 1.0);
    float a = acos(clamp(dot(p, c), -1.0, 1.0));
    vec3 u = normalize(cross(c, vec3(0.3, 1.0, 0.2)));
    vec3 w = cross(c, u);
    vec2 q = normalize(vec2(dot(p, u), dot(p, w)) + 1e-5);
    float streak = pow(sat(noise(vec3(q * 6.0, float(i))) * 1.5 + 0.35), 2.5);
    rays += streak * exp(-a * 5.5) * smoothstep(0.02, 0.05, a) * 0.7 + exp(-sq(a / 0.028)) * 0.55;
  }
  vec3 col = mix(vec3(0.30, 0.275, 0.265), vec3(0.70, 0.665, 0.63), sat(tone));
  col = mix(col, vec3(0.64, 0.46, 0.35), smoothstep(0.0, 0.5, fbm(p * 2.3 + 11.0, 4)) * 0.45);
  col += rays * vec3(0.30, 0.29, 0.27);
  return vec4(col, 0.55 + h * 0.33 + broad * 0.1 + fine * 0.05);
}`

const VENUS = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  // Super-rotating cloud decks shear into a sideways V around the planet.
  float s = abs(lat) / 90.0;
  float a = s * s * 2.4 + fbm(p * 1.4, 4) * 0.35;
  vec3 q = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a));
  vec3 w = vec3(fbm(q * 2.0, 4), fbm(q * 2.0 + 7.0, 4), fbm(q * 2.0 + 13.0, 4));
  float broad = fbm(vec3(q.x * 1.5, q.y * 4.2, q.z * 1.5) + w * 1.3, 6);
  float wisps = fbm(vec3(q.x * 3.4, q.y * 15.0, q.z * 3.4) + w * 3.0, 6);
  float t = sat(0.52 + broad * 0.95 + wisps * 0.42);
  vec3 col = mix(vec3(0.63, 0.43, 0.24), vec3(0.85, 0.68, 0.46), smoothstep(0.1, 0.55, t));
  col = mix(col, vec3(0.96, 0.90, 0.78), smoothstep(0.5, 0.95, t));
  col = mix(col, vec3(0.93, 0.87, 0.75), smoothstep(0.62, 0.95, s) * 0.6);
  return vec4(col, 0.5 + wisps * 0.2);
}`

const VENUS_RADAR = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec3 w = vec3(fbm(p * 2.2, 5), fbm(p * 2.2 + 5.0, 5), fbm(p * 2.2 + 9.0, 5));
  float high = smoothstep(-0.02, 0.26, fbm(p * 1.5 + w * 0.5 + 2.0, 6));
  float cracks = pow(ridged(p * 7.0 + w * 2.5, 6), 3.0);
  float lava = fbm(p * 5.0 + w * 4.0, 6);
  // Coronae: ringed volcanic rises found only on Venus.
  float rings = 0.0;
  for (int i = 0; i < 14; i++) {
    vec3 c = normalize(hash3(vec3(float(i) * 2.0 + 5.0, 3.0, 9.0)) * 2.0 - 1.0);
    float size = 0.05 + 0.10 * hash3(vec3(float(i), 1.0, 1.0)).x;
    float d = length(p - c) / size + noise(p * 22.0) * 0.12;
    rings += exp(-sq((d - 1.0) / 0.09)) + 0.6 * exp(-sq((d - 0.72) / 0.06));
  }
  float v = 0.20 + lava * 0.28 + high * 0.24 + cracks * (0.35 + high) * 0.8 + rings * 0.22;
  vec3 col = mix(vec3(0.16, 0.05, 0.02), vec3(0.78, 0.33, 0.07), smoothstep(0.0, 0.5, v));
  col = mix(col, vec3(1.0, 0.82, 0.46), smoothstep(0.42, 1.0, v));
  return vec4(col, sat(0.3 + v * 0.5));
}`

const EARTH_COMMON = /* glsl */ `
uniform sampler2D uLand;
vec2 uvOf(vec3 p) { return vec2(atan(p.z, -p.x) / TAU + step(p.z, 0.0), 1.0 - acos(clamp(p.y, -1.0, 1.0)) / PI); }
float landAt(vec3 p, float lod) { return textureLod(uLand, uvOf(normalize(p)), lod).r; }
float spot(float lat, float lon, vec4 s) {
  float dx = (mod(lon - s.y + 540.0, 360.0) - 180.0) / s.w;
  float dy = (lat - s.x) / s.z;
  return exp(-dx * dx - dy * dy);
}`

const EARTH = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec3 jitter = vec3(noise(p * 90.0), noise(p * 90.0 + 5.0), noise(p * 90.0 + 9.0)) * 0.0016;
  float land = smoothstep(0.35, 0.65, landAt(p + jitter, 0.0));
  float shelf = landAt(p, 4.5);
  float moisture = fbm(p * 4.0 + 3.0, 5);
  float relief = ridged(p * 6.0 + 1.0, 7);
  float grain = fbm(p * 40.0, 5);

  float arid = 1.1 * spot(lat, lon, vec4(23, 8, 9, 26)) + 1.0 * spot(lat, lon, vec4(24, 47, 10, 14))
    + 0.9 * spot(lat, lon, vec4(41, 92, 7, 22)) + 0.8 * spot(lat, lon, vec4(40, 60, 8, 12))
    + 1.1 * spot(lat, lon, vec4(-25, 131, 8, 14)) + 0.8 * spot(lat, lon, vec4(34, -112, 8, 9))
    + 0.8 * spot(lat, lon, vec4(-24, -69, 12, 4)) + 0.7 * spot(lat, lon, vec4(-43, -69, 8, 5))
    + 0.8 * spot(lat, lon, vec4(-23, 19, 8, 8)) + 0.5 * spot(lat, lon, vec4(31, 66, 7, 9));
  arid = sat(arid + moisture * 0.35);
  float al = abs(lat);

  vec3 forest = mix(vec3(0.13, 0.25, 0.10), vec3(0.24, 0.33, 0.13), sat(moisture + 0.5));
  vec3 grass = mix(vec3(0.36, 0.40, 0.18), vec3(0.50, 0.46, 0.26), sat(grain + 0.5));
  vec3 desert = mix(vec3(0.80, 0.62, 0.39), vec3(0.67, 0.44, 0.26), sat(grain * 1.5 + relief * 0.4));
  vec3 boreal = vec3(0.19, 0.26, 0.17);
  vec3 ground = mix(forest, grass, smoothstep(9.0, 24.0, al + moisture * 16.0) * 0.8);
  ground = mix(ground, boreal, smoothstep(46.0, 58.0, al + moisture * 8.0));
  ground = mix(ground, desert, smoothstep(0.30, 0.68, arid));
  ground = mix(ground, vec3(0.42, 0.37, 0.32), smoothstep(0.62, 0.95, relief) * 0.55);
  ground *= 0.86 + grain * 0.5;

  float cold = al + moisture * 9.0 + relief * 5.0;
  float ice = max(smoothstep(69.0, 76.0, cold), lat < -60.0 ? 1.0 : 0.0);
  ice = max(ice, sat(1.6 * spot(lat, lon, vec4(73, -41, 11, 17))));
  ice = max(ice, smoothstep(0.80, 0.95, relief) * smoothstep(24.0, 40.0, al) * 0.75);
  ground = mix(ground, vec3(0.93, 0.95, 0.97), ice);

  vec3 sea = mix(vec3(0.020, 0.075, 0.185), vec3(0.030, 0.135, 0.275), sat(fbm(p * 3.0, 4) + 0.5));
  sea = mix(sea, vec3(0.09, 0.37, 0.46), smoothstep(0.02, 0.5, shelf) * (1.0 - smoothstep(40.0, 70.0, al)) * 0.85);
  float seaIce = smoothstep(76.0, 81.0, al + grain * 14.0);
  sea = mix(sea, vec3(0.84, 0.89, 0.93), seaIce);
  float solid = max(land, seaIce);
  return vec4(mix(sea, ground, land), solid < 0.5 ? 0.0 : 0.42 + relief * 0.3 + grain * 0.06);
}`

/** Red: cloud cover. Green: city lights. */
const EARTH_AUX = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec3 w = vec3(fbm(p * 2.0, 5), fbm(p * 2.0 + 4.0, 5), fbm(p * 2.0 + 8.0, 5));
  vec3 q = vec3(p.x, p.y * 1.7, p.z);
  // A handful of cyclones wind the cloud field around themselves.
  for (int i = 0; i < 7; i++) {
    vec3 c = normalize(hash3(vec3(float(i) + 1.0, 4.0, 2.0)) * 2.0 - 1.0);
    c = normalize(vec3(c.x, sign(c.y) * (0.35 + 0.4 * abs(c.y)), c.z));
    float d = length(p - c);
    float a = 1.5 * exp(-d * d * 60.0) * sign(c.y);
    vec3 r = q - c;
    q = c + r * cos(a) + cross(c, r) * sin(a) + c * dot(c, r) * (1.0 - cos(a));
  }
  float field = fbm(q * 3.0 + w * 1.9, 8);
  float wisps = fbm(vec3(q.x * 5.0, q.y * 13.0, q.z * 5.0) + w * 3.0, 7);
  float al = abs(lat);
  float belts = 0.20 * exp(-sq((lat - 5.0) / 8.0)) + 0.13 * smoothstep(34.0, 56.0, al) - 0.14 * exp(-sq((al - 23.0) / 9.0));
  float cloud = smoothstep(0.02, 0.48, field + wisps * 0.34 + belts);

  float land = smoothstep(0.4, 0.6, landAt(p, 0.0));
  float coast = 1.0 - landAt(p, 5.0);
  float people = spot(lat, lon, vec4(49, 10, 9, 18)) + spot(lat, lon, vec4(38, -84, 8, 14)) + 1.1 * spot(lat, lon, vec4(24, 79, 9, 9))
    + spot(lat, lon, vec4(32, 114, 9, 9)) + 1.2 * spot(lat, lon, vec4(36, 138, 5, 5)) + 0.7 * spot(lat, lon, vec4(-21, -46, 8, 8))
    + 0.5 * spot(lat, lon, vec4(8, 5, 5, 9)) + 0.5 * spot(lat, lon, vec4(30, 31, 3, 3)) + 0.4 * spot(lat, lon, vec4(-28, 28, 5, 5))
    + 0.6 * spot(lat, lon, vec4(36, -120, 6, 4)) + 0.5 * spot(lat, lon, vec4(0, 108, 9, 9)) + 0.4 * spot(lat, lon, vec4(-34, 148, 5, 6));
  people = sat(people + 0.10 * coast);
  float towns = smoothstep(0.30, 0.62, noise(p * 150.0) + noise(p * 340.0) * 0.5 + people * 0.34);
  float sprawl = smoothstep(0.1, 0.6, fbm(p * 46.0, 4) + people * 0.3);
  return vec4(cloud, land * people * (towns * 1.1 + sprawl * 0.16) * (1.0 - smoothstep(60.0, 70.0, al)), 0.0, 1.0);
}`

const MARS = /* glsl */ `
float cone(vec3 p, vec2 at, float size) {
  vec2 r = radians(at);
  vec3 c = vec3(cos(r.x) * cos(r.y), sin(r.x), -cos(r.x) * sin(r.y));
  float d = length(p - c) / size;
  return smoothstep(1.0, 0.12, d) - 0.75 * smoothstep(0.17, 0.12, d);
}
vec4 surface(vec3 p, float lat, float lon) {
  vec3 w = vec3(fbm(p * 2.0, 5), fbm(p * 2.0 + 5.0, 5), fbm(p * 2.0 + 9.0, 5));
  float broad = fbm(p * 1.5 + w * 0.8 + 20.0, 6);
  float fine = fbm(p * 26.0 + w * 2.0, 7);
  float dunes = ridged(p * 8.0 + w * 1.2, 7);
  float south = smoothstep(16.0, -22.0, lat + w.x * 22.0);
  float h = (craters(p, 3.1, 0.42) * 0.42 + craters(p, 7.0, 0.5) * 0.28 + craters(p, 16.0, 0.55) * 0.17) * (0.22 + 0.78 * south);
  h += broad * 0.35 + fine * 0.12 + dunes * 0.10 + south * 0.14;

  // Tharsis volcanoes.
  float peaks = cone(p, vec2(18, -134), 0.20) * 1.2 + cone(p, vec2(-9, -121), 0.10) + cone(p, vec2(1, -113), 0.10) + cone(p, vec2(11, -104), 0.10);
  h += peaks * 0.55;

  // Valles Marineris: branching canyons four thousand kilometres long.
  float x = (lon + 66.0) / 33.0;
  float line = -9.0 - x * 3.0 + noise(vec3(lon * 0.09, 2.0, 0.0)) * 4.0;
  float width = (1.0 - smoothstep(0.55, 1.0, abs(x))) * (2.9 + noise(vec3(lon * 0.28, 8.0, 0.0)) * 1.9);
  float off = abs(lat - line + noise(p * 24.0) * 1.1);
  float canyon = width > 0.05 ? smoothstep(width, width * 0.35, off) : 0.0;
  float side = abs(lat - line - 4.6 + noise(p * 20.0 + 3.0) * 1.6);
  canyon = max(canyon, smoothstep(1.3, 0.3, side) * (1.0 - smoothstep(0.35, 0.62, abs(x + 0.1))) * 0.8);
  h -= canyon * 0.75;

  vec3 col = mix(vec3(0.60, 0.30, 0.17), vec3(0.83, 0.52, 0.32), sat(0.5 + broad * 1.1 + fine * 0.2));
  float basalt = smoothstep(0.03, 0.17, fbm(p * 1.9 + w * 0.7 + 31.0, 8) + south * 0.10 - abs(lat + 12.0) * 0.0026);
  basalt *= 1.0 - 0.9 * exp(-sq(sq((lon + 66.0) / 46.0)) - sq(sq((lat + 8.0) / 17.0)));
  col = mix(col, vec3(0.29, 0.165, 0.125), basalt * 0.82);
  col = mix(col, vec3(0.90, 0.66, 0.45), smoothstep(0.1, 0.5, fbm(p * 1.8 + 50.0, 5)) * 0.4);
  col = mix(col, vec3(0.27, 0.11, 0.065), canyon * 0.85);
  col = mix(col, vec3(0.80, 0.50, 0.33), sat(peaks) * 0.35);
  col *= 0.80 + sat(0.5 + h * 0.5) * 0.36 + fine * 0.13 + dunes * 0.10;
  float cap = max(smoothstep(79.0, 82.5, lat + fine * 12.0 + w.x * 6.0), smoothstep(81.0, 84.5, -lat + fine * 12.0 + w.y * 6.0));
  col = mix(col, vec3(0.95, 0.92, 0.89), cap);
  return vec4(col, sat(0.5 + h * 0.42 + cap * 0.08));
}`

const GIANTS_COMMON = /* glsl */ `
float band(float lat, float a, float b, float s) { return smoothstep(a - s, a + s, lat) * (1.0 - smoothstep(b - s, b + s, lat)); }
float turn(float lon, float centre) { return mod(lon - centre + 540.0, 360.0) - 180.0; }
`

const JUPITER = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  // Great Red Spot, in units of its own radius.
  vec2 g = vec2(turn(lon, 0.0) * cos(radians(lat)) / 10.5, (lat + 22.0) / 6.4);
  float gd = length(g);
  float wrap = exp(-sq(sq(gd * 0.72)));
  float wake = smoothstep(0.0, 9.0, -turn(lon, 14.0)) * smoothstep(-75.0, -12.0, turn(lon, 14.0));

  // Belts are dragged around the spot, then churned by progressively finer eddies.
  float ang = 2.5 * exp(-gd * gd * 0.6);
  vec3 q = p;
  if (gd < 3.0) {
    vec2 r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * g;
    float la = radians(r.y * 6.4 - 22.0), lo = radians(r.x * 10.5 / cos(radians(lat)));
    vec3 s = vec3(cos(la) * cos(lo), sin(la), -cos(la) * sin(lo));
    q = mix(s, p, smoothstep(1.6, 3.0, gd));
  }
  vec3 stretch = vec3(1.0, 6.0, 1.0);
  vec3 w1 = vec3(fbm(q * stretch * 2.6, 5), fbm(q * stretch * 2.6 + 7.0, 5), fbm(q * stretch * 2.6 + 15.0, 5));
  vec3 w2 = vec3(fbm(q * stretch * 5.5 + w1 * 2.4, 5), fbm(q * stretch * 5.5 + w1 * 2.4 + 9.0, 5), fbm(q * stretch * 5.5 + w1 * 2.4 + 21.0, 5));
  float eddies = fbm(q * stretch * 9.0 + w2 * (3.6 + wake * 2.5), 7);
  float threads = fbm(vec3(q.x * 4.0, q.y * 60.0, q.z * 4.0) + w2 * 2.6, 6);
  float y = lat + w1.x * 4.2 + w2.y * 3.4 + eddies * 1.9 + clamp(g.y * 2.0, -1.0, 1.0) * 3.4 * exp(-sq((gd - 1.25) / 0.5)) * step(0.0, 2.6 - gd);

  vec3 cream = vec3(0.925, 0.865, 0.760);
  vec3 white = vec3(0.975, 0.945, 0.885);
  vec3 tan_ = vec3(0.800, 0.655, 0.495);
  vec3 rust = vec3(0.640, 0.400, 0.255);
  vec3 umber = vec3(0.455, 0.275, 0.190);
  vec3 slate = vec3(0.530, 0.535, 0.545);

  vec3 col = mix(cream, tan_, sat(0.46 + threads * 1.0));
  col = mix(col, white, band(y, -6.5, 6.0, 1.5) * 0.85);
  col = mix(col, white, band(y, -30.0, -23.0, 1.6) * 0.6);
  col = mix(col, rust, band(y, 6.8, 17.5, 1.1) * sat(0.86 + eddies * 0.9));
  col = mix(col, umber, band(y, 8.0, 13.0, 1.3) * sat(0.45 + threads * 1.5));
  col = mix(col, rust, band(y, -20.5, -7.5, 1.2) * sat(0.72 + eddies * 1.1));
  col = mix(col, umber, band(y, -11.5, -8.2, 1.0) * sat(0.5 + threads * 1.4));
  col = mix(col, tan_, band(y, 23.5, 28.0, 0.9) * 0.95);
  col = mix(col, rust, band(y, 24.5, 26.5, 0.8) * 0.5);
  col = mix(col, rust, band(y, -36.0, -30.5, 1.1) * 0.75);
  col = mix(col, tan_ * 0.9, band(y, 34.0, 38.0, 1.2) * 0.75);
  col = mix(col, umber, band(y, -45.0, -41.0, 1.4) * 0.42);
  // Blue-grey festoons trail from the northern edge of the equatorial zone.
  float plume = smoothstep(0.12, 0.5, noise(vec3(p.x * 5.0, 1.0, p.z * 5.0) + w1 * 0.8) + eddies * 0.5);
  col = mix(col, slate, band(y, 2.0, 7.2, 1.2) * plume * 0.72);
  // Torn white cloud in the wake of the spot.
  col = mix(col, white, band(y, -19.0, -9.0, 1.8) * wake * smoothstep(0.02, 0.35, eddies) * 0.75);
  float polar = smoothstep(44.0, 72.0, abs(lat));
  col = mix(col, mix(slate, umber, 0.38) * (1.0 + threads * 0.35), polar * 0.78);
  col *= 0.97 + threads * 0.30 + eddies * 0.24;

  // Spot body: pale collar, brick interior, spiral grain.
  float spiral = fbm(vec3(g * mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * 2.4, gd * 3.0), 5);
  vec3 spotCol = mix(vec3(0.70, 0.315, 0.195), vec3(0.84, 0.49, 0.33), sat(gd * 0.7 + spiral * 0.9));
  col = mix(col, white, smoothstep(1.5, 1.12, gd) * 0.72);
  col = mix(col, spotCol, smoothstep(1.08, 0.86, gd + spiral * 0.12));
  col = mix(col, vec3(0.60, 0.24, 0.15), exp(-gd * gd * 12.0) * 0.5);

  // String of white ovals.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec3 r = hash3(vec3(fi, 2.0, 5.0));
    vec2 o = vec2(turn(lon, fi * 33.0 - 40.0 + r.x * 12.0) * 0.84 / (2.4 + r.y), (lat + 38.0 + r.z) / (1.6 + r.y * 0.5));
    float d = length(o);
    col = mix(col, umber, smoothstep(1.7, 1.1, d) * 0.45);
    col = mix(col, white, smoothstep(1.05, 0.7, d));
  }
  return vec4(col, 0.5 + eddies * 0.3 + threads * 0.1);
}`

const SATURN = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec3 stretch = vec3(1.0, 8.0, 1.0);
  float w = fbm(p * stretch * 2.2, 5);
  float eddies = fbm(p * stretch * 6.0 + w * 2.0, 6);
  float threads = fbm(vec3(p.x * 1.6, p.y * 46.0, p.z * 1.6) + w * 0.8, 5);
  float y = lat + w * 1.6 + eddies * 0.7;
  float stripes = noise(vec3(0.5, y * 0.16, 2.0)) * 0.65 + noise(vec3(1.5, y * 0.42, 7.0)) * 0.4;
  vec3 col = mix(vec3(0.735, 0.600, 0.395), vec3(0.955, 0.870, 0.665), sat(0.56 + stripes * 0.85 + threads * 0.26));
  col = mix(col, vec3(0.985, 0.925, 0.765), band(y, -7.0, 9.0, 3.0) * 0.7);
  col = mix(col, vec3(0.80, 0.625, 0.40), band(y, 14.0, 21.0, 2.0) * 0.4);
  // The north polar jet really is a hexagon.
  float a = radians(lon), k = PI / 3.0;
  float hex = (90.0 - lat) * cos(mod(a, k) - k * 0.5) / cos(k * 0.5);
  col = mix(col, vec3(0.58, 0.565, 0.45), smoothstep(34.0, 10.0, 90.0 - lat) * 0.55);
  col = mix(col, vec3(0.40, 0.40, 0.33), exp(-sq((hex - 12.0) / 0.9)) * 0.7);
  col *= 1.0 + eddies * 0.10;
  return vec4(col, 0.5 + threads * 0.15);
}`

const URANUS = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  float w = fbm(p * vec3(1.0, 4.0, 1.0) * 1.6, 4);
  float y = lat + w * 4.0;
  float bands = noise(vec3(0.0, y * 0.09, 3.0)) * 0.6 + noise(vec3(0.0, y * 0.24, 8.0)) * 0.25;
  vec3 col = mix(vec3(0.34, 0.66, 0.73), vec3(0.56, 0.84, 0.86), sat(0.5 + bands * 0.75));
  col = mix(col, vec3(0.74, 0.92, 0.91), smoothstep(38.0, 78.0, y) * 0.6);
  float streak = smoothstep(0.34, 0.56, fbm(p * vec3(3.0, 24.0, 3.0) + w, 5)) * band(y, 22.0, 46.0, 5.0);
  col = mix(col, vec3(0.95), streak * 0.5);
  return vec4(col, 0.5);
}`

const NEPTUNE = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec2 s = vec2(turn(lon, 0.0) * cos(radians(lat)) / 11.0, (lat + 20.0) / 5.8);
  float d = length(s);
  vec3 stretch = vec3(1.0, 5.0, 1.0);
  vec3 w = vec3(fbm(p * stretch * 2.0, 5), fbm(p * stretch * 2.0 + 6.0, 5), fbm(p * stretch * 2.0 + 12.0, 5));
  float eddies = fbm(p * stretch * 4.0 + w * 2.4, 7);
  float y = lat + w.x * 6.0 + eddies * 2.5;
  float bands = noise(vec3(1.0, y * 0.075, 5.0)) * 0.7 + noise(vec3(4.0, y * 0.2, 1.0)) * 0.35;
  vec3 col = mix(vec3(0.115, 0.215, 0.62), vec3(0.275, 0.47, 0.90), sat(0.48 + bands * 0.85 + eddies * 0.45));
  col = mix(col, vec3(0.26, 0.21, 0.64), smoothstep(42.0, 80.0, abs(y)) * 0.55);
  // Great Dark Spot with the bright methane cloud that rode along its southern edge.
  col = mix(col, vec3(0.055, 0.095, 0.34), smoothstep(1.15, 0.6, d + eddies * 0.35) * 0.86);
  float companion = smoothstep(0.30, 0.0, abs(d - 1.18 + eddies * 0.4)) * smoothstep(0.1, 0.9, -s.y);
  float cirrus = smoothstep(0.20, 0.62, fbm(p * vec3(3.2, 34.0, 3.2) + w * 2.2, 7) + 0.10)
    * (band(y, -42.0, -26.0, 5.0) + 0.7 * band(y, 18.0, 33.0, 5.0));
  col = mix(col, vec3(0.94, 0.965, 1.0), sat(companion * 0.75 + cirrus * 0.8));
  return vec4(col, 0.5 + eddies * 0.1);
}`

/** Not a planet: the galactic plane, stored as faint sRGB light. */
const MILKY_WAY = /* glsl */ `
vec4 surface(vec3 p, float lat, float lon) {
  vec3 n = normalize(vec3(0.42, 0.83, -0.36));
  float h = dot(p, n);
  vec3 core = normalize(cross(n, vec3(0.2, 0.1, 1.0)));
  float bulge = pow(sat(dot(p, core) * 0.5 + 0.5), 5.0);
  vec3 w = vec3(fbm(p * 2.0, 5), fbm(p * 2.0 + 4.0, 5), fbm(p * 2.0 + 9.0, 5));
  float y = h + w.x * 0.10;
  float glow = exp(-sq(y / (0.16 + bulge * 0.16))) * (0.35 + bulge * 0.95);
  float clumps = sat(0.55 + fbm(p * 5.0 + w * 1.6, 7) * 1.3);
  float dust = smoothstep(0.0, 0.42, fbm(p * 3.4 + w * 2.0 + 30.0, 7) + 0.26 * exp(-sq(y / 0.055)));
  float v = glow * clumps * (1.0 - dust * 0.82);
  vec3 col = mix(vec3(0.30, 0.38, 0.62), vec3(0.74, 0.66, 0.62), sat(bulge * 1.1 + v * 0.2));
  return vec4(col * v * 0.34, 1.0);
}`

export interface Surface {
  source: string
  /** Longest side in pixels on a desktop GPU. Phones bake at half. */
  width: 2048 | 4096
  usesLand?: boolean
}

export const SURFACES = {
  milkyWay: { source: MILKY_WAY, width: 2048 },
  mercury: { source: MERCURY, width: 4096 },
  venus: { source: VENUS, width: 2048 },
  venusRadar: { source: VENUS_RADAR, width: 4096 },
  earth: { source: EARTH_COMMON + EARTH, width: 4096, usesLand: true },
  earthAux: { source: EARTH_COMMON + EARTH_AUX, width: 4096, usesLand: true },
  mars: { source: MARS, width: 4096 },
  jupiter: { source: GIANTS_COMMON + JUPITER, width: 4096 },
  saturn: { source: GIANTS_COMMON + SATURN, width: 2048 },
  uranus: { source: GIANTS_COMMON + URANUS, width: 2048 },
  neptune: { source: GIANTS_COMMON + NEPTUNE, width: 2048 },
} satisfies Record<string, Surface>

export type SurfaceId = keyof typeof SURFACES
