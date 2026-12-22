import { WARDS } from '../data/places'
import { nearestWard, wardAt } from './geo'
import { norm } from './text'
import type { Origin } from './types'

type LatLon = [number, number]

let ringsPromise: Promise<LatLon[][][]> | null = null

/** Tải lười đa giác ranh giới 168 phường/xã (chỉ khi người dùng cần định vị). */
export function loadWardRings(): Promise<LatLon[][][]> {
  if (!ringsPromise) {
    ringsPromise = fetch('/data/ward-rings.json')
      .then((r) => (r.ok ? (r.json() as Promise<LatLon[][][]>) : []))
      .catch(() => [])
  }
  return ringsPromise
}

/** Tạo Origin từ tọa độ thực (GPS hoặc chạm trên bản đồ), xác định phường cục bộ trên máy. */
export async function originFromPoint(point: LatLon, label: string, approx = false): Promise<Origin> {
  const rings = await loadWardRings()
  let wardId = rings.length ? wardAt(point, rings) : -1
  if (wardId < 0) {
    const near = nearestWard(point, WARDS)
    if (near.km <= 8) wardId = near.ward.id
  }
  return { point, label, wardId, approx }
}

/** Nhận diện tên phường/xã trong chuỗi địa chỉ (không dựng RegExp động từ input → chống ReDoS). */
export function matchWardFromText(raw: string): number {
  const folded = norm(raw)
  if (!folded) return -1
  let best = -1
  let bestLen = 0
  for (const w of WARDS) {
    const wn = norm(w.name)
    const wf = norm(w.fullName)
    const hitFull = (' ' + folded + ' ').includes(' ' + wf + ' ')
    const hitShort =
      folded === wn ||
      (' ' + folded + ' ').includes(' phuong ' + wn + ' ') ||
      (' ' + folded + ' ').includes(' xa ' + wn + ' ') ||
      (' ' + folded + ' ').includes(' p ' + wn + ' ')
    if ((hitFull || hitShort) && wn.length > bestLen) {
      best = w.id
      bestLen = wn.length
    }
  }
  return best
}

/** Tìm tọa độ từ địa chỉ nhập vào: ưu tiên proxy /api/geocode, dự phòng Photon hoặc tâm phường cục bộ. */
export async function resolveAddress(query: string): Promise<{ origin?: Origin; error?: string }> {
  const q = query.trim().slice(0, 140)
  if (!q) return { error: 'Vui lòng nhập địa chỉ hoặc tên phường/xã.' }

  const wardId = matchWardFromText(q)
  const onlyWard =
    wardId >= 0 &&
    norm(q).replace(/^(phuong|xa|dac khu|p)\s+/, '') === norm(WARDS[wardId].name)
  if (onlyWard) {
    const w = WARDS[wardId]
    return {
      origin: { point: w.center, label: w.fullName, wardId: w.id, approx: true },
    }
  }

  // 1) Thử gọi proxy /api/geocode (trên Vercel)
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 5500)
    const r = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
    clearTimeout(timer)
    if (r.ok) {
      const ct = r.headers.get('content-type') ?? ''
      if (ct.includes('application/json')) {
        const j = (await r.json()) as { lat?: number; lon?: number }
        if (typeof j.lat === 'number' && typeof j.lon === 'number') {
          return { origin: await originFromPoint([j.lat, j.lon], q, false) }
        }
      }
    }
  } catch {
    // Bỏ qua khi chạy Vite thuần chưa có /api
  }

  // 2) Dự phòng Photon giới hạn trong vùng TP.HCM mở rộng
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 6000)
    const url =
      'https://photon.komoot.io/api/?limit=1&bbox=106.2,10.2,107.5,11.5&q=' +
      encodeURIComponent(q + ', Hồ Chí Minh')
    const r = await fetch(url, { signal: ctrl.signal })
    clearTimeout(timer)
    if (r.ok) {
      const j = (await r.json()) as { features?: { geometry?: { coordinates?: [number, number] } }[] }
      const c = j.features?.[0]?.geometry?.coordinates
      if (c) {
        return { origin: await originFromPoint([c[1], c[0]], q, false) }
      }
    }
  } catch {
    // Tiếp tục xuống dự phòng cục bộ
  }

  // 3) Dự phòng offline theo tâm phường nếu nhận diện được phường trong câu
  if (wardId >= 0) {
    const w = WARDS[wardId]
    return { origin: { point: w.center, label: w.fullName, wardId: w.id, approx: true } }
  }

  return {
    error:
      'Chưa tìm thấy địa chỉ này. Bạn hãy ghi kèm tên phường (ví dụ: “Phường Sài Gòn”, “Phường Thủ Đức”) hoặc chọn điểm trực tiếp trên tab Bản đồ.',
  }
}

/** Ước tính thời gian đi xe máy trong đô thị từ khoảng cách chim bay (dùng khi offline/không tốn API). */
export function estimateMotorbikeMinutes(airKm: number): { roadKm: number; minutes: number } {
  const roadKm = airKm * 1.28
  const minutes = Math.max(3, Math.round((roadKm / 26) * 60))
  return { roadKm, minutes }
}
