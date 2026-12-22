import { fmtKm } from './geo'
import type { Level, Origin, Ownership, Place, RegStatus } from './types'

export const LEVEL_LABEL: Record<Level, string> = { D: 'Ban đầu', B: 'Cơ bản', S: 'Chuyên sâu', K: 'Huyện' }
export const STATUS_LABEL: Record<RegStatus, string> = {
  new: 'Nhận đăng ký mới',
  renew: 'Chỉ gia hạn thẻ cũ',
  special: 'Chỉ đối tượng riêng',
}
export const OWNERSHIP_LABEL: Record<Ownership, string> = {
  P: 'Công lập',
  T: 'Tư nhân',
  U: 'Thuộc doanh nghiệp',
}

export { fmtKm }

/** Liên kết chỉ đường Google Maps (mở trong app bản đồ trên điện thoại). */
export function directionsUrl(p: Place, origin?: Origin | null): string {
  const dest = [p.name, p.address ?? p.area ?? 'TP. Hồ Chí Minh'].join(', ')
  const base = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest)
  return origin ? base + '&origin=' + origin.point.join(',') : base
}

export function addressLine(p: Place): string {
  return p.address ?? (p.area ? p.area + ' · địa chỉ chi tiết đang được cập nhật' : '')
}
