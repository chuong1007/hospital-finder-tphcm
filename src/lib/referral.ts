import { PLACES, placePoint } from '../data/places'
import { km } from './geo'
import type { Origin, Place } from './types'

/**
 * Gợi ý cơ sở đăng ký KCB ban đầu gần bạn có thể làm đầu mối chuyển tuyến lên bệnh viện chuyên khoa:
 * bệnh viện cấp cơ bản/chuyên sâu, đang nhận đăng ký mới, không giới hạn tuổi, không có điều kiện kèm theo.
 * Đây là gợi ý tham khảo, việc chuyển tuyến do bác sĩ quyết định theo chuyên môn.
 */
export function referralOptions(origin: Origin, limit = 3): { place: Place; km: number }[] {
  return PLACES.filter(
    (p) =>
      p.bhyt &&
      p.status === 'new' &&
      p.type === 'bv' &&
      (p.level === 'B' || p.level === 'S') &&
      !p.bhyt.minAge &&
      !p.bhyt.conditions.length,
  )
    .map((p) => {
      const pt = placePoint(p)
      return { place: p, km: pt ? km(origin.point, pt) : Infinity }
    })
    .filter((x) => Number.isFinite(x.km))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
}
