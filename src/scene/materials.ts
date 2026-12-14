import * as THREE from 'three'
import { COMMON, FAST_NOISE } from './glsl.ts'

const WORLD_VERTEX = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

/** Adds light without touching alpha, so page text behind the canvas stays visible. */
const LIGHT: Partial<THREE.ShaderMaterialParameters> = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
}

const PREMULTIPLIED: Partial<THREE.ShaderMaterialParameters> = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
}

export interface Shared {
  uNoise: THREE.IUniform<THREE.Data3DTexture>
  uTime: THREE.IUniform<number>
}

export interface RingSpec {
  texture: THREE.Texture
  inner: number
  outer: number
}

export interface PlanetLook {
  bump?: number
  /** Width of the soft terminator. 0 is airless. */
  haze?: number
  air?: THREE.ColorRepresentation
  airAmount?: number
  grain?: number
  kind?: 'plain' | 'earth' | 'venus'
  tint?: THREE.ColorRepresentation
  gain?: number
}

const KIND = { plain: 0, earth: 1, venus: 2 } as const

export function planetMaterial(
  shared: Shared,
  look: PlanetLook,
  map: THREE.Texture,
  aux: THREE.Texture | null,
  centre: THREE.Vector3,
  ring: (RingSpec & { normal: THREE.Vector3 }) | null,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    defines: { KIND: KIND[look.kind ?? 'plain'], ...(ring ? { RING: 1 } : {}) },
    uniforms: {
      ...shared,
      uMap: { value: map },
      uAux: { value: aux ?? map },
      uCentre: { value: centre },
      uBump: { value: look.bump ?? 0 },
      uHaze: { value: look.haze ?? 0 },
      uAir: { value: new THREE.Color(look.air ?? '#000') },
      uAirAmount: { value: look.airAmount ?? 0 },
      uGrain: { value: look.grain ?? 0 },
      uTint: { value: new THREE.Color(look.tint ?? '#fff').multiplyScalar(look.gain ?? 1) },
      uReveal: { value: 0 },
      uRing: { value: ring?.texture ?? null },
      uRingNormal: { value: ring?.normal ?? new THREE.Vector3(0, 1, 0) },
      uRingSpan: { value: new THREE.Vector2(ring?.inner ?? 0, ring?.outer ?? 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld; varying vec3 vObject; varying vec3 vNormalW; varying vec3 vEast; varying vec2 vUv;
      void main() {
        vUv = uv;
        vObject = normalize(position);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        mat3 m = mat3(modelMatrix);
        vNormalW = normalize(m * normal);
        vEast = m * vec3(position.z, 0.0, -position.x);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}${FAST_NOISE}
      uniform sampler2D uMap, uAux, uRing;
      uniform vec3 uCentre, uAir, uTint, uRingNormal;
      uniform vec2 uRingSpan;
      uniform float uBump, uHaze, uAirAmount, uGrain, uReveal, uTime;
      varying vec3 vWorld; varying vec3 vObject; varying vec3 vNormalW; varying vec3 vEast; varying vec2 vUv;

      void main() {
        vec3 N0 = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 L = normalize(-uCentre);
        vec4 m = texture(uMap, vUv);
        vec3 N = N0;
        float bump = uBump;

        #if KIND == 2
          float edge = mix(1.15, -1.15, uReveal) + (vnoise(vObject * 9.0) - 0.5) * 0.1;
          float radar = smoothstep(edge - 0.015, edge + 0.015, vObject.y);
          m = mix(m, texture(uAux, vUv), radar);
          bump *= radar;
        #endif

        if (bump > 0.0) {
          vec2 px = 1.4 / vec2(textureSize(uMap, 0));
          #if KIND == 2
            #define HEIGHT(o) texture(uAux, vUv + o).a
          #else
            #define HEIGHT(o) texture(uMap, vUv + o).a
          #endif
          float c = HEIGHT(vec2(0.0));
          float dx = (HEIGHT(vec2(px.x, 0.0)) - c) / max(0.12, length(vObject.xz));
          float dy = HEIGHT(vec2(0.0, px.y)) - c;
          vec3 E = normalize(vEast);
          N = normalize(N0 - bump * (dx * E + dy * cross(N0, E)));
        }

        vec3 albedo = toLinear(m.rgb) * uTint;
        if (uGrain > 0.0) {
          float g = vfbm(vObject * 190.0, 3) / 0.875 - 0.5;
          albedo *= 1.0 + g * uGrain;
        }

        float ndl0 = dot(N0, L), ndl = dot(N, L);
        float fres = 1.0 - max(dot(N0, V), 0.0);
        float day = smoothstep(-uHaze, uHaze + 0.22, ndl0);
        float light = mix(max(ndl, 0.0) * smoothstep(-0.02, 0.08, ndl0), max(ndl, 0.0) * 0.72 + day * 0.28, step(0.001, uHaze));
        vec3 sun = vec3(1.0, 0.965, 0.91) * 1.55;
        // Long light paths near the terminator lose blue.
        sun *= mix(vec3(1.0), mix(vec3(1.0, 0.52, 0.26), vec3(1.0), smoothstep(0.0, 0.34, ndl0)), uAirAmount * 0.8);
        float shade = 1.0;

        #ifdef RING
          float t = -dot(N0, uRingNormal) / dot(L, uRingNormal);
          if (t > 0.0) {
            float r = length(N0 + t * L);
            float u = (r - uRingSpan.x) / (uRingSpan.y - uRingSpan.x);
            if (u > 0.0 && u < 1.0) shade = 1.0 - texture(uRing, vec2(u, 0.5)).a * 0.86;
          }
        #endif

        #if KIND == 1
          float ocean = 1.0 - smoothstep(0.1, 0.35, m.a);
          vec2 drift = vec2(uTime * 0.00022, 0.0);
          float cloud = texture(uAux, vUv + drift).r;
          float detail = vfbm(vObject * 60.0 + 3.0, 4);
          cloud = sat(cloud * (0.62 + detail * 0.85));
          vec3 E1 = normalize(vEast);
          vec2 toSun = vec2(dot(E1, L), dot(cross(N0, E1), L)) * 0.0022;
          float shadow = texture(uAux, vUv + drift + toSun).r;
          albedo *= 1.0 - shadow * 0.5;
          vec3 H = normalize(L + V);
          float glint = pow(max(dot(N0, H), 0.0), 70.0) * ocean * (1.0 - cloud) * 0.9;
          albedo = mix(albedo, vec3(0.93, 0.95, 1.0), cloud);
          light = mix(light, max(ndl0, 0.0) * 0.8 + day * 0.2, cloud);
          vec3 col = albedo * sun * light + glint * sun * day;
          float night = 1.0 - smoothstep(-0.22, 0.06, ndl0);
          col += vec3(1.0, 0.62, 0.26) * texture(uAux, vUv).g * night * (1.0 - cloud * 0.8) * 1.5;
        #else
          vec3 col = albedo * sun * light * shade;
        #endif

        #if KIND == 2
          float rim = exp(-sq((vObject.y - edge) / 0.012)) * step(0.002, uReveal) * step(uReveal, 0.998);
          col = mix(col, albedo * 0.9 * (0.25 + 0.75 * sat(dot(N, V))), radar * 0.45);
          col += vec3(1.0, 0.72, 0.32) * rim * 1.6;
        #endif

        float limb = pow(fres, 3.2) * 0.9 + fres * 0.10;
        col = mix(col, uAir * sun * day, sat(limb * uAirAmount));
        // Darkened limb reads as a sphere on bodies without much air.
        col *= 1.0 - pow(fres, 5.0) * 0.35 * (1.0 - uAirAmount);
        gl_FragColor = vec4(toScreen(col), 1.0);
      }`,
  })
}

/** Glow outside the limb, strongest on the day side, flaring when backlit. */
export function airMaterial(centre: THREE.Vector3, radius: number, height: number, color: THREE.ColorRepresentation, strength: number) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    side: THREE.BackSide,
    uniforms: {
      uCentre: { value: centre },
      uRadius: { value: radius },
      uTop: { value: height },
      uColor: { value: new THREE.Color(color) },
      uStrength: { value: strength },
    },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uCentre, uColor; uniform float uRadius, uTop, uStrength;
      varying vec3 vWorld;
      void main() {
        vec3 v = normalize(vWorld - cameraPosition), L = normalize(-uCentre);
        vec3 near = cameraPosition + v * dot(uCentre - cameraPosition, v) - uCentre;
        float b = length(near) / uRadius;
        float h = sat((uTop - b) / (uTop - 1.0));
        float day = smoothstep(-0.34, 0.55, dot(normalize(near), L));
        float back = pow(max(dot(v, L), 0.0), 6.0);
        vec3 tint = mix(uColor, vec3(1.0, 0.72, 0.45), back * 0.25);
        vec3 col = tint * (pow(h, 3.4) * 0.8 + pow(h, 14.0) * 0.7) * (day + back * 1.3) * uStrength;
        gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)) * smoothstep(0.0, 0.25, h) + dither(gl_FragCoord.xy), 0.0);
      }`,
  })
}

export function ringMaterial(shared: Shared, spec: RingSpec, centre: THREE.Vector3, radius: number, normal: THREE.Vector3, color: THREE.ColorRepresentation) {
  return new THREE.ShaderMaterial({
    ...PREMULTIPLIED,
    side: THREE.DoubleSide,
    uniforms: {
      ...shared,
      uRing: { value: spec.texture },
      uSpan: { value: new THREE.Vector2(spec.inner, spec.outer) },
      uCentre: { value: centre },
      uRadius: { value: radius },
      uNormal: { value: normal },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}${FAST_NOISE}
      uniform sampler2D uRing; uniform vec2 uSpan; uniform vec3 uCentre, uNormal, uColor; uniform float uRadius;
      varying vec3 vWorld;
      void main() {
        vec3 P = (vWorld - uCentre) / uRadius;
        float r = length(P), u = (r - uSpan.x) / (uSpan.y - uSpan.x);
        if (u < 0.0 || u > 1.0) discard;
        vec4 s = texture(uRing, vec2(u, 0.5));
        // Ringlets finer than the profile map resolves, faded out before they alias.
        float span = fwidth(r);
        float fine = (texture(uRing, vec2(fract(u * 7.3), 0.5)).a - 0.5) * smoothstep(0.004, 0.0006, span);
        float finer = (vnoise(vec3(r * 900.0, 0.5, 0.5)) - 0.5) * smoothstep(0.0012, 0.0002, span);
        float a = sat(s.a * (1.0 + fine * 0.45 + finer * 0.5));
        vec3 L = normalize(-uCentre), V = normalize(cameraPosition - vWorld);
        float along = dot(P, L);
        float shadow = along < 0.0 ? smoothstep(0.985, 1.015, length(P - along * L)) : 1.0;
        // Sunlight scatters off one face and filters through to the other.
        float lit = dot(L, uNormal) * dot(V, uNormal) > 0.0 ? 1.0 : 0.24 + 0.5 * (1.0 - a);
        float forward = pow(max(dot(-V, L), 0.0), 8.0) * 1.2;
        vec3 col = toLinear(uColor) * s.r * 1.25 * (lit + forward) * shadow;
        col += toLinear(uColor) * s.r * 0.012;
        gl_FragColor = vec4(toScreen(col) * a, a);
      }`,
  })
}

export function sunMaterial(shared: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uIgnite: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vObject; varying vec3 vWorld; varying vec3 vNormalW;
      void main() {
        vObject = normalize(position);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}${FAST_NOISE}
      uniform float uTime, uIgnite;
      varying vec3 vObject; varying vec3 vWorld; varying vec3 vNormalW;
      void main() {
        vec3 p = vObject;
        float t = uTime * 0.035;
        vec3 w = vec3(vfbm(p * 3.0 + t, 3), vfbm(p * 3.0 + 9.0 - t, 3), vfbm(p * 3.0 + 19.0 + t * 0.6, 3)) - 0.44;
        float regions = vfbm(p * 2.6 + w * 1.6 + 3.0, 4) / 0.94;
        float plasma = vfbm(p * 10.0 + w * 5.0 + t, 5);
        float veins = 1.0 - abs(vfbm(p * 17.0 + w * 9.0 - t * 1.6, 4) - 0.47) * 4.6;
        float cells = vfbm(p * 84.0 + w * 10.0 + t * 5.0, 3);
        float lively = smoothstep(0.50, 0.74, regions);
        float hole = smoothstep(0.45, 0.28, regions);
        float heat = 0.20 + plasma * 0.50 + max(veins, 0.0) * 0.20 * (0.5 + lively) + (cells - 0.44) * 0.34 + lively * 0.30 - hole * 0.17;
        float spots = smoothstep(0.69, 0.83, vfbm(p * 6.5 + w * 1.2 + 40.0, 3) / 0.875 + lively * 0.07);
        heat -= spots * 0.75;
        float mu = max(dot(normalize(vNormalW), normalize(cameraPosition - vWorld)), 0.0);
        heat *= 0.60 + 0.40 * sqrt(mu);
        vec3 col = mix(vec3(0.16, 0.012, 0.0), vec3(0.95, 0.16, 0.012), smoothstep(0.02, 0.42, heat));
        col = mix(col, vec3(1.55, 0.52, 0.06), smoothstep(0.34, 0.74, heat));
        col = mix(col, vec3(3.4, 2.1, 0.85), smoothstep(0.70, 1.16, heat));
        col += vec3(1.5, 0.48, 0.07) * sq(sq(1.0 - mu)) * 0.9;
        // Seen from far away the disc saturates to white.
        float far = smoothstep(300.0, 1400.0, distance(cameraPosition, vWorld));
        col = mix(col, vec3(9.0, 7.6, 5.6), far);
        gl_FragColor = vec4(toScreen(col * (0.15 + 0.85 * uIgnite)), 1.0);
      }`,
  })
}

/** Camera-facing plane through the Sun's centre. Radii are measured in units of the visible limb. */
export function coronaMaterial(shared: Shared, extent: number) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    uniforms: { ...shared, uLimb: { value: 1 }, uIgnite: { value: 1 }, uExtent: { value: extent } },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}${FAST_NOISE}
      uniform float uTime, uLimb, uIgnite, uExtent;
      varying vec2 vUv;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0 * uExtent / uLimb;
        float r = length(q);
        if (r > uExtent / uLimb) discard;
        vec2 d = q / max(r, 1e-3);
        float t = uTime * 0.05;
        float rays = vfbm(vec3(d * 3.2, r * 0.32 - t), 5);
        float fine = vfbm(vec3(d * 13.0, r * 0.55 - t * 1.8), 4);
        float h = max(r - 1.0, 0.0);
        float glow = exp(-h * 7.0) * 0.85 + exp(-h * 1.9) * (0.10 + rays * 0.62) * (0.55 + fine * 0.7);
        glow += 0.055 / (0.30 + h * h * 1.6);
        // Prominences: loops of plasma rooted at the limb.
        float arcs = vfbm(vec3(d * 8.0 + t * 0.4, h * 7.0 - t * 1.6), 4);
        float gate = smoothstep(0.55, 0.72, vfbm(vec3(d * 2.1 + 8.0, t * 0.5), 2) / 0.75);
        float prom = smoothstep(0.17, 0.0, abs(arcs - 0.50) * 2.2) * exp(-h * 15.0) * gate * 1.7;
        float edge = smoothstep(uExtent / uLimb, uExtent / uLimb * 0.35, r);
        vec3 col = mix(vec3(1.0, 0.27, 0.045), vec3(1.0, 0.63, 0.28), exp(-h * 3.0)) * glow * edge;
        col += vec3(1.0, 0.22, 0.05) * prom;
        gl_FragColor = vec4(pow(col * uIgnite, vec3(1.0 / 1.7)) + dither(gl_FragCoord.xy) * 2.0, 0.0);
      }`,
  })
}

/** Star-like glare that keeps a minimum size on screen, so the Sun stays findable from Neptune. */
export function glareMaterial() {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    uniforms: { uAmount: { value: 0 } },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uAmount; varying vec2 vUv;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0; float r = length(q);
        float core = 0.0016 / (r * r + 0.0009), halo = 0.018 / (r + 0.05);
        float streak = 0.0011 / (abs(q.y) + 0.0035) * exp(-abs(q.x) * 4.2);
        vec3 col = vec3(1.0, 0.90, 0.74) * core + vec3(1.0, 0.72, 0.42) * halo + vec3(0.62, 0.76, 1.0) * streak;
        gl_FragColor = vec4(col * smoothstep(1.0, 0.25, r) * uAmount + dither(gl_FragCoord.xy), 0.0);
      }`,
  })
}

export function skyMaterial(map: THREE.Texture) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    side: THREE.BackSide,
    uniforms: { uMap: { value: map }, uFade: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = clip.xyww; }',
    fragmentShader: `${COMMON} uniform sampler2D uMap; uniform float uFade; varying vec2 vUv;
      void main() { gl_FragColor = vec4(texture(uMap, vUv).rgb * uFade + dither(gl_FragCoord.xy) * 1.5, 0.0); }`,
  })
}

export function starMaterial(shared: Shared, pixelRatio: number) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    depthTest: true,
    uniforms: { ...shared, uPixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec4 aStar; // rgb, magnitude
      uniform float uTime, uPixelRatio; varying vec3 vColor;
      void main() {
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = clip.xyww;
        float m = aStar.a;
        float twinkle = 1.0 + 0.22 * sin(uTime * (0.7 + m * 2.0) + position.x * 40.0);
        gl_PointSize = (1.15 + m * m * 3.4) * uPixelRatio;
        vColor = aStar.rgb * (0.24 + m * 0.95) * twinkle;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vColor * smoothstep(1.0, 0.1, r), 0.0);
      }`,
  })
}

/** Motes fixed in space around the camera. They stretch along the flight path as speed rises. */
export function dustMaterial(box: number) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    uniforms: { uVelocity: { value: new THREE.Vector3() }, uAmount: { value: 0 }, uBox: { value: box } },
    vertexShader: /* glsl */ `
      attribute float aTail;
      uniform vec3 uVelocity; uniform float uBox; varying float vFade;
      void main() {
        vec3 p = mod(position * uBox - cameraPosition, uBox) - uBox * 0.5;
        float d = length(p) / (uBox * 0.5);
        vFade = smoothstep(1.0, 0.55, d) * smoothstep(0.04, 0.2, d) * (1.0 - aTail);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p - uVelocity * aTail, 1.0);
      }`,
    fragmentShader: 'uniform float uAmount; varying float vFade; void main() { gl_FragColor = vec4(vec3(0.72, 0.80, 1.0) * vFade * uAmount, 0.0); }',
  })
}

export function orbitMaterial() {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    uniforms: { uOpacity: { value: 0.12 } },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying vec3 vWorld;
      void main() {
        float d = distance(cameraPosition, vWorld);
        gl_FragColor = vec4(vec3(0.66, 0.74, 0.92) * uOpacity * smoothstep(90.0, 620.0, d) * smoothstep(200.0, 420.0, length(cameraPosition)), 0.0);
      }`,
  })
}

/** Pulses run along each magnetic field line from pole to pole. */
export function fieldMaterial(shared: Shared, color: THREE.ColorRepresentation) {
  return new THREE.ShaderMaterial({
    ...LIGHT,
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 aLine; varying vec2 vLine;
      void main() { vLine = aLine; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity, uTime; varying vec2 vLine;
      void main() {
        float pulse = pow(fract(vLine.x * 1.5 - uTime * 0.11 + vLine.y), 7.0);
        gl_FragColor = vec4(uColor * (0.20 + pulse * 0.95) * uOpacity * smoothstep(0.0, 0.06, vLine.x) * smoothstep(1.0, 0.94, vLine.x), 0.0);
      }`,
  })
}

export function rockMaterial() {
  return new THREE.ShaderMaterial({
    ...PREMULTIPLIED,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vWorld; varying float vTone;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vTone = fract(instanceMatrix[3].x * 0.37);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON} varying vec3 vWorld; varying float vTone;
      void main() {
        vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        float l = max(dot(N, normalize(-vWorld)), 0.0);
        vec3 c = mix(vec3(0.20, 0.17, 0.15), vec3(0.42, 0.33, 0.26), vTone);
        // Fades in on approach, so the belt never clutters the view from a planet.
        float seen = smoothstep(430.0, 250.0, distance(cameraPosition, vWorld));
        if (seen < 0.01) discard;
        gl_FragColor = vec4(toScreen(c * (l * 1.5 + 0.004)) * seen, seen);
      }`,
  })
}
