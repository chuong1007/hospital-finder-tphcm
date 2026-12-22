import type { Place } from './types'

export type OpenState = 'open24' | 'open' | 'closing' | 'closed' | 'unknown'

export interface OpenInfo {
  state: OpenState
  label: string
}

/**
 * Phân tích văn bản giờ khám sang trạng thái hiện tại (Đang mở / Sắp đóng / Đã đóng / Trực 24/24).
 * Luôn coi là ước tính tham khảo; văn bản nguyên văn của BHXH vẫn được hiển thị trong chi tiết.
 */
export function getOpenStatus(place: Place, now: Date = new Date()): OpenInfo {
  const f = place.bhyt
  if (f?.er) {
    return { state: 'open24', label: 'Trực / Cấp cứu 24/24' }
  }
  const day = now.getDay() // 0 CN, 6 T7
  const mins = now.getHours() * 60 + now.getMinutes()
  const raw = (f?.hours ?? '').toLowerCase()

  if (!f) {
    // Bệnh viện chuyên khoa lớn trong thư mục: hành chính T2-T6, sáng T7
    if (day === 0) return { state: 'closed', label: 'Nghỉ Chủ nhật (trừ cấp cứu)' }
    if (day === 6) {
      if (mins >= 420 && mins < 690) return { state: 'open', label: 'Khám sáng Thứ 7' }
      return { state: 'closed', label: 'Ngoài giờ khám T7' }
    }
    if (mins >= 420 && mins < 990) {
      return mins >= 930
        ? { state: 'closing', label: 'Sắp hết giờ hành chính' }
        : { state: 'open', label: 'Trong giờ hành chính' }
    }
    return { state: 'closed', label: 'Ngoài giờ hành chính' }
  }

  if (day === 0 && !f.sunday && !/chủ nhật|cn\b|cả tuần|tất cả các ngày/.test(raw)) {
    return { state: 'closed', label: 'Nghỉ Chủ nhật' }
  }
  const hasSat = /thứ 7|thứ bảy|t7|t2\s*-\s*t7|thứ 2 đến thứ 7|cả tuần|tất cả các ngày/.test(raw)
  if (day === 6 && !hasSat && !f.sunday) {
    return { state: 'closed', label: 'Nghỉ Thứ 7' }
  }

  // Trích khung giờ đầu tiên và cuối cùng trong ngày (ví dụ 7h00 - 11h30, chiều 13h00 - 16h30)
  const times = [...raw.matchAll(/(\d{1,2})\s*[h:]\s*(\d{0,2})/g)].map((m) => {
    const h = Number(m[1])
    const mm = Number(m[2] || '0')
    return h <= 24 && mm < 60 ? h * 60 + mm : -1
  }).filter((x) => x >= 300 && x <= 1320)

  const openAt = times.length ? Math.min(...times) : 420 // 7:00
  const closeAt = times.length >= 2 ? Math.max(...times) : 1005 // 16:45

  // Khung nghỉ trưa phổ biến 11:30–13:00 nếu văn bản tách sáng/chiều
  const hasLunchBreak = /sáng[\s\S]{0,60}chiều/.test(raw)
  if (hasLunchBreak && mins >= 690 && mins < 780) {
    return { state: 'closed', label: 'Nghỉ trưa (mở lại ~13h)' }
  }
  if (mins >= openAt && mins < closeAt) {
    if (closeAt - mins <= 35) return { state: 'closing', label: 'Sắp đóng cửa' }
    return { state: 'open', label: 'Đang mở cửa' }
  }
  return { state: 'closed', label: 'Ngoài giờ khám' }
}

export function isCurrentlyOpen(place: Place, now: Date = new Date()): boolean {
  const s = getOpenStatus(place, now).state
  return s === 'open24' || s === 'open' || s === 'closing'
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/**
 * Chuẩn hóa cách ghi giờ tiếng Việt sang dạng rõ ràng HH:MM - HH:MM.
 * Ví dụ: "từ 7 giờ đến 16 giờ" → "từ 07:00 - 16:00",
 * "07 giờ 30 phút đến 11 giờ 30 phút" → "07:30 - 11:30",
 * "07h00 đến 11h00" → "07:00 - 11:00".
 */
export function formatHoursText(text: string): string {
  if (!text) return text
  let out = text
    // "07 giờ 30 phút", "13giờ 30", "7 giờ 00"
    .replace(/\b(\d{1,2})\s*giờ\s*(\d{1,2})(?:\s*phút)?\b/gi, (_, h, m) => {
      const hh = Number(h)
      const mm = Number(m)
      return hh <= 24 && mm < 60 ? `${pad2(hh)}:${pad2(mm)}` : `${h} giờ ${m}`
    })
    // "7 giờ", "16 giờ"
    .replace(/\b(\d{1,2})\s*giờ(?:\s*00)?(?:\s*phút)?\b/gi, (_, h) => {
      const hh = Number(h)
      return hh <= 24 ? `${pad2(hh)}:00` : `${h} giờ`
    })
    // "7h30", "07h00", "7h"
    .replace(/\b(\d{1,2})\s*h\s*(\d{2})?\b/gi, (_, h, m) => {
      const hh = Number(h)
      const mm = m ? Number(m) : 0
      return hh <= 24 && mm < 60 ? `${pad2(hh)}:${pad2(mm)}` : `${h}h${m ?? ''}`
    })
    // "7:00" -> "07:00"
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => {
      const hh = Number(h)
      const mm = Number(m)
      return hh <= 24 && mm < 60 ? `${pad2(hh)}:${pad2(mm)}` : `${h}:${m}`
    })
    // "07:00 đến 16:00" -> "07:00 - 16:00"
    .replace(/(\d{2}:\d{2})\s+(?:đến|tới)\s+(\d{2}:\d{2})/gi, '$1 - $2')

  return out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}

/**
 * Trả về chuỗi khung giờ làm việc gọn gàng để hiển thị khi hover vào tag trạng thái giờ.
 */
export function getHoursSummary(place: Place): string {
  const f = place.bhyt
  if (!f) {
    return 'Thứ 2 – Thứ 6: 07:00 - 16:30\nSáng Thứ 7: 07:00 - 11:30\nNghỉ CN (trừ cấp cứu)\n(Tham khảo giờ hành chính)'
  }
  const raw = (f.hours ?? '').trim()
  if (raw) {
    const cleaned = formatHoursText(raw)
    if (f.er && !/24\s*\/\s*(24|7)|cả ngày|suốt ngày/.test(cleaned.toLowerCase())) {
      return `Cấp cứu / trực: 24/24\n${cleaned}`
    }
    return cleaned
  }
  if (f.er) {
    return 'Trực / Cấp cứu 24/24 (tất cả các ngày)'
  }
  return 'Chưa có khung giờ chi tiết.\nVui lòng liên hệ cơ sở để xác nhận.'
}

