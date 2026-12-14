/** Shared GLSL: a pixel-quality hash noise for baking and a texture noise for per-frame work. */

export const COMMON = /* glsl */ `
#define PI 3.14159265359
#define TAU 6.28318530718
float sat(float x) { return clamp(x, 0.0, 1.0); }
// pow() is undefined for a negative base, so squares are written out.
float sq(float x) { return x * x; }
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 filmic(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float dither(vec2 p) { return (fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }
vec3 toScreen(vec3 c) { return pow(filmic(c), vec3(1.0 / 2.2)) + dither(gl_FragCoord.xy); }
`

/** Gradient noise on an integer hash. Expensive, only used when baking surface maps. */
export const BAKE_NOISE = /* glsl */ `
uvec3 pcg3(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 hash3(vec3 p) { return vec3(pcg3(uvec3(ivec3(p) + 32768))) / 4294967295.0; }
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(hash3(i + o) * 2.0 - 1.0, f - o)
  return 1.3 * mix(
    mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
    mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm(vec3 p, int octaves) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < octaves; i++) { s += a * noise(p); p = p * 2.03 + 17.17; a *= 0.5; }
  return s;
}
float ridged(vec3 p, int octaves) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < octaves; i++) { float n = 1.0 - abs(noise(p)) * 1.8; s += a * n * n; p = p * 2.07 + 9.31; a *= 0.5; }
  return s;
}
// Impact field: bowls with raised rims. Returns height, roughly -1 to 0.4.
float craters(vec3 p, float scale, float coverage) {
  p = p * scale + scale * 3.7;
  vec3 cell = floor(p);
  float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = cell + vec3(x, y, z);
    vec3 r = hash3(c);
    float pick = fract(r.x * 37.7 + r.y * 11.3);
    if (pick > coverage) continue;
    float radius = 0.12 + 0.42 * r.z * r.z;
    float d = length(c + r - p) / radius;
    if (d > 1.7) continue;
    float bowl = d < 1.0 ? max(d * d - 1.0, -0.72) : 0.0;
    float rim = 0.38 * exp(-sq((d - 1.0) / 0.16));
    h += (bowl + rim) * (0.35 + radius * 1.4);
  }
  return h;
}
`

/** Value noise from a 32 cubed random texture. One fetch per octave. */
export const FAST_NOISE = /* glsl */ `
uniform highp sampler3D uNoise;
float vnoise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  return texture(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0).r;
}
float vfbm(vec3 p, int octaves) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < octaves; i++) { s += a * vnoise(p); p = p * 2.03 + 5.1; a *= 0.5; }
  return s;
}
`
