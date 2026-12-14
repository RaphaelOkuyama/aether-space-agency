import * as THREE from 'three'

/** Seeded generator: the same sky for every visitor. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function noiseTexture(): THREE.Data3DTexture {
  const random = seeded(7)
  const data = new Uint8Array(32 ** 3).map(() => random() * 256)
  const texture = new THREE.Data3DTexture(data, 32, 32, 32)
  texture.format = THREE.RedFormat
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}

export function starGeometry(count: number): THREE.BufferGeometry {
  const random = seeded(42)
  const galacticPole = new THREE.Vector3(0.42, 0.83, -0.36).normalize()
  const positions = new Float32Array(count * 3)
  const stars = new Float32Array(count * 4)
  const tints = ['#9db8ff', '#c9d8ff', '#ffffff', '#fff3df', '#ffd9a8', '#ffb98a'].map((c) => new THREE.Color(c))
  const p = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    p.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize()
    // Pull about half of the stars towards the plane of the galaxy.
    if (i % 2) p.addScaledVector(galacticPole, -p.dot(galacticPole) * (0.5 + random() * 0.45)).normalize()
    p.toArray(positions, i * 3)
    tints[Math.floor(random() * tints.length)].toArray(stars, i * 4)
    stars[i * 4 + 3] = random() ** 5
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aStar', new THREE.BufferAttribute(stars, 4))
  return geometry
}

export function dustGeometry(count: number): THREE.BufferGeometry {
  const random = seeded(3)
  const positions = new Float32Array(count * 6)
  const tails = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const p = [random(), random(), random()]
    positions.set([...p, ...p], i * 6)
    tails[i * 2 + 1] = 1
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aTail', new THREE.BufferAttribute(tails, 1))
  return geometry
}

export function orbitGeometry(radius: number): THREE.BufferGeometry {
  const points = Array.from({ length: 1440 }, (_, i) => {
    const a = (i / 1440) * Math.PI * 2
    return new THREE.Vector3(Math.cos(a) * radius, 0, -Math.sin(a) * radius)
  })
  return new THREE.BufferGeometry().setFromPoints(points)
}

/**
 * Dipole field lines, r = L sin^2(theta), around an axis along +Y.
 * aLine.x runs 0 to 1 along a line, aLine.y offsets its pulse.
 */
export function fieldGeometry(): THREE.BufferGeometry {
  const positions: number[] = []
  const lines: number[] = []
  const segments = 96
  for (const [shell, count] of [[1.5, 8], [2.1, 10], [3, 12], [4.4, 12]]) {
    for (let k = 0; k < count; k++) {
      const azimuth = ((k + shell) / count) * Math.PI * 2
      const at = (i: number) => {
        const theta = 0.06 + (i / segments) * (Math.PI - 0.12)
        const r = shell * Math.sin(theta) ** 2
        return [r * Math.sin(theta) * Math.cos(azimuth), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(azimuth)]
      }
      for (let i = 0; i < segments; i++) {
        positions.push(...at(i), ...at(i + 1))
        lines.push(i / segments, azimuth + shell, (i + 1) / segments, azimuth + shell)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aLine', new THREE.Float32BufferAttribute(lines, 2))
  return geometry
}

/** Main belt, scattered along the corridor the camera flies between Mars and Jupiter. */
export function asteroidBelt(from: THREE.Vector3, to: THREE.Vector3, count: number, material: THREE.Material): THREE.InstancedMesh {
  const random = seeded(19)
  const rock = new THREE.IcosahedronGeometry(1, 2)
  const points = rock.getAttribute('position')
  const v = new THREE.Vector3()
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i)
    const lump = Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) * 0.22 + Math.sin(v.z * 5.3 + v.x * 4) * 0.11
    v.multiplyScalar(1 + lump)
    points.setXYZ(i, v.x, v.y * 0.72, v.z * 0.86)
  }
  const mesh = new THREE.InstancedMesh(rock, material, count)
  const along = to.clone().sub(from)
  const side = new THREE.Vector3().crossVectors(along, THREE.Object3D.DEFAULT_UP).normalize()
  const dummy = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    const t = 0.42 + random() * 0.28
    const reach = 10 + random() ** 1.6 * 230
    const angle = random() * Math.PI * 2
    dummy.position
      .copy(from)
      .addScaledVector(along, t)
      .addScaledVector(side, Math.cos(angle) * reach)
      .add(v.set(0, Math.sin(angle) * reach * 0.5, 0))
    dummy.scale.setScalar(0.25 + random() ** 4 * 5)
    dummy.rotation.set(random() * 6, random() * 6, random() * 6)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  mesh.computeBoundingSphere()
  return mesh
}
