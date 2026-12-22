import type { Ward } from './types'

type LatLon = [number, number]

/** Khoảng cách đường chim bay (km), công thức haversine. */
export function km(a: LatLon, b: LatLon): number {
  const r = Math.PI / 180
  const d =
    Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(d))
}

export function fmtKm(d: number): string {
  return d < 1 ? '< 1 km' : '≈ ' + d.toFixed(d < 10 ? 1 : 0).replace('.', ',') + ' km'
}

/** Điểm nằm trong vòng đa giác? (ray casting; điểm và vòng đều dạng [lat, lon]) */
export function inRing(p: LatLon, ring: LatLon[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]
    const b = ring[j]
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside
  }
  return inside
}

/** Tìm phường chứa điểm. Trả -1 nếu không nằm trong phường nào. */
export function wardAt(p: LatLon, rings: LatLon[][][]): number {
  return rings.findIndex((poly) => poly.some((r) => inRing(p, r)))
}

/** Phường có tâm gần điểm nhất (dùng khi chưa tải đa giác). */
export function nearestWard(p: LatLon, wards: Ward[]): { ward: Ward; km: number } {
  let best = wards[0]
  let bd = Infinity
  for (const w of wards) {
    const d = km(p, w.center)
    if (d < bd) {
      bd = d
      best = w
    }
  }
  return { ward: best, km: bd }
}
