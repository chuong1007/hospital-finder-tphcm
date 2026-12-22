import type { BhytFacility } from './types'

/** Lương cơ sở áp dụng từ 1/7/2026 (theo prototype gốc). */
export const BASE_SALARY = 2_530_000
/** Ngưỡng 15% lương cơ sở: dưới mức này một lần khám được hưởng 100% trong phạm vi. */
export const TH_100 = BASE_SALARY * 0.15

export const PLACE_LABEL: Record<PlaceKind, string> = {
  D: 'Cấp ban đầu',
  B1: 'Cấp cơ bản: tuyến huyện cũ, hoặc dưới 50 điểm',
  B2: 'Cấp cơ bản: tuyến tỉnh, trung ương cũ, hoặc 50 đến dưới 70 điểm',
  S1: 'Cấp chuyên sâu: tuyến tỉnh cũ',
  S2: 'Cấp chuyên sâu: trường hợp còn lại (tuyến trung ương cũ)',
}

export type PlaceKind = 'D' | 'B1' | 'B2' | 'S1' | 'S2'

export interface CostInput {
  /** Mức hưởng trên thẻ: 80 | 95 | 100 */
  rate: number
  place: PlaceKind
  kind: 'out' | 'in'
  route: 'ok' | 'self'
  /** Chi phí trong phạm vi BHYT (đồng). */
  cost: number
  /** Chi phí ngoài phạm vi / dịch vụ theo yêu cầu (đồng). */
  extra: number
  /** Đủ 5 năm liên tục và đã cùng chi trả quá 6 lần lương cơ sở. */
  fiveYears: boolean
}

export interface CostResult {
  fund: number
  you: number
  why: string
}

/** Hệ số quỹ chi trả khi tự đi khám không đúng tuyến. */
function selfVisitFactor(c: CostInput): number {
  if (c.place === 'D') return 1
  if (c.place[0] === 'B') return c.kind === 'in' || c.place === 'B1' ? 1 : 0.5
  if (c.place === 'S1') return c.kind === 'in' ? 1 : 0.5
  return c.kind === 'in' ? 0.4 : 0
}

const vnd = (n: number) => Math.round(n).toLocaleString('vi-VN') + ' đ'

/** Ước tính chi phí khám chữa bệnh BHYT (logic chuyển nguyên từ prototype). */
export function estimate(c: CostInput): CostResult {
  const full = c.route === 'ok'
  let factor = 1
  let why = 'Đúng nơi đăng ký, chuyển đúng quy định hoặc cấp cứu: hưởng theo mức trên thẻ.'
  if (!full) {
    factor = selfVisitFactor(c)
    why = `Tự đi khám: quỹ trả ${factor * 100}% của mức hưởng.`
  }
  let r = c.rate / 100
  if (full && c.cost > 0 && c.cost < TH_100) {
    r = 1
    why = `Chi phí một lần dưới ${vnd(TH_100)}: hưởng 100% phần trong phạm vi.`
  } else if (full && c.fiveYears) {
    r = 1
    why = 'Đủ 5 năm liên tục và đã cùng chi trả quá 6 lần lương cơ sở trong năm: hưởng 100%.'
  }
  const fund = c.cost * r * factor
  return { fund, you: c.cost - fund + c.extra, why }
}

/** Mức đóng BHYT hộ gia đình (người thứ 1: 100%, 2: 70%, 3: 60%, 4: 50%, từ 5: 40%). */
export function householdPremiums(n: number): { rate: number; yearly: number }[] {
  const rates = [1, 0.7, 0.6, 0.5, 0.4]
  const year = BASE_SALARY * 0.045 * 12
  return Array.from({ length: n }, (_, i) => {
    const rate = rates[Math.min(i, 4)]
    return { rate, yearly: year * rate }
  })
}

/** Điều kiện tuổi đăng ký tại cơ sở. */
export function ageOK(f: BhytFacility, age: number | null): boolean {
  if (!age) return true
  if (f.minAge && age < f.minAge) return false
  // Bệnh viện Nhi Đồng Thành phố: không nhận từ 15 tuổi (quy định riêng trong danh sách).
  if (f.code === '79-532' && age >= 15) return false
  return true
}

export interface RegWindow {
  open: boolean
  /** Số ngày còn lại (đang mở: đến hạn chót; chưa mở: đến ngày mở). */
  days: number
  from: Date
  to: Date
  quarter: number
}

/** Đợt đổi nơi đăng ký KCB: 15 ngày đầu mỗi quý. */
export function nextRegWindow(now: Date = new Date()): RegWindow {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    for (const m of [0, 3, 6, 9]) {
      const from = new Date(y, m, 1)
      const to = new Date(y, m, 15)
      if (today <= to) {
        const quarter = m / 3 + 1
        return today >= from
          ? { open: true, days: Math.round((to.getTime() - today.getTime()) / 864e5), from, to, quarter }
          : { open: false, days: Math.round((from.getTime() - today.getTime()) / 864e5), from, to, quarter }
      }
    }
  }
  throw new Error('unreachable')
}

export const fmtVnd = vnd
