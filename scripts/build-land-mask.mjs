// Rasterises Natural Earth coastlines (public domain, via world-atlas) into the
// greyscale land mask used by the Earth shader. Run: node scripts/build-land-mask.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
import { feature } from 'topojson-client'

const W = 2048
const H = 1024
const SUB = 4 // vertical sub-scanlines; horizontal coverage is analytic

const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json', 'utf8'))
const polygons = feature(topo, topo.objects.land).features.flatMap((f) =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates,
)
// Unwrap longitudes so rings crossing the antimeridian stay continuous. Holes subtract.
const rings = polygons.flatMap((polygon) =>
  polygon.map((ring, index) => {
    let offset = 0
    const points = ring.map(([x, y], i) => {
      if (i && x - ring[i - 1][0] > 180) offset -= 360
      if (i && x - ring[i - 1][0] < -180) offset += 360
      return [x + offset, y]
    })
    return { points, sign: index ? -1 : 1 }
  }),
)

const coverage = new Float32Array(W * H)
for (let s = 0; s < H * SUB; s++) {
  const lat = 90 - ((s + 0.5) / (H * SUB)) * 180
  const row = Math.floor(s / SUB) * W
  for (const { points, sign } of rings) {
    const hits = []
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1]
      const [x1, y1] = points[i]
      if (y0 > lat !== y1 > lat) hits.push(((x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0) + 180) / 360) * W)
    }
    hits.sort((a, b) => a - b)
    for (let i = 0; i + 1 < hits.length; i += 2) {
      for (let x = Math.floor(hits[i]); x < hits[i + 1]; x++) {
        const cover = Math.min(x + 1, hits[i + 1]) - Math.max(x, hits[i])
        coverage[row + (((x % W) + W) % W)] += (sign * cover) / SUB
      }
    }
  }
  // The source outline stops short of the south pole.
  if (lat < -83.5) coverage.fill(1, row, row + W)
}

const raw = Buffer.alloc((W + 1) * H)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = Math.round(Math.min(1, coverage[y * W + x]) * 255)

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8 // bit depth; colour type 0 = greyscale
writeFileSync(
  'public/earth-land.png',
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]),
)
