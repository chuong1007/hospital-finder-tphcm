import facilitiesJson from './facilities.json'
import wardsJson from './wards.json'
import { DIRECTORY } from './directory'
import { KNOWN_COORDS } from './coords'
import { norm } from '../lib/text'
import type { BhytFacility, Place, SpecialtyScore, Ward } from '../lib/types'

export const FACILITIES = facilitiesJson as BhytFacility[]
export const WARDS = wardsJson as Ward[]

/** Gợi ý chuyên khoa suy ra từ tên cơ sở (điểm thấp hơn điểm biên tập). */
// Mẫu trên chuỗi đã bỏ dấu, trừ các từ dễ nhầm khi bỏ dấu (mắt/mật, răng/rạng, thận/thân) → so khớp có dấu.
const NAME_HINTS: [RegExp, string, string][] = [
  [/\bnhi\b|\bnhi dong\b/, 'nhi', 'Cơ sở có chuyên khoa nhi (suy ra từ tên).'],
  [/phu san|san phu/, 'san-phu', 'Cơ sở sản phụ khoa (suy ra từ tên).'],
  [/rang ham mat|nha khoa|\|răng\|/, 'rang-ham-mat', 'Cơ sở răng hàm mặt (suy ra từ tên).'],
  [/\|mắt\|/, 'mat', 'Cơ sở chuyên khoa mắt (suy ra từ tên).'],
  [/tai mui hong/, 'tai-mui-hong', 'Cơ sở tai mũi họng (suy ra từ tên).'],
  [/da lieu/, 'da-lieu', 'Cơ sở da liễu (suy ra từ tên).'],
  [/tim mach|\btim\b/, 'tim-mach', 'Cơ sở tim mạch (suy ra từ tên).'],
  [/ung buou/, 'ung-thu', 'Cơ sở ung bướu (suy ra từ tên).'],
  [/y hoc co truyen|dong y|y duoc hoc dan toc/, 'yhct', 'Cơ sở y học cổ truyền (suy ra từ tên).'],
  [/phuc hoi chuc nang|\bphcn\b|vat ly tri lieu/, 'phcn', 'Cơ sở phục hồi chức năng (suy ra từ tên).'],
  [/tam than/, 'tam-than', 'Cơ sở tâm thần (suy ra từ tên).'],
  [/\blao\b|\bphoi\b/, 'ho-hap', 'Cơ sở lao – phổi (suy ra từ tên).'],
  [/chan thuong|chinh hinh/, 'xuong-khop', 'Cơ sở chấn thương chỉnh hình (suy ra từ tên).'],
  [/than nhan tao|\|thận\||tiet nieu/, 'than-tiet-nieu', 'Cơ sở thận – tiết niệu (suy ra từ tên).'],
  [/nhiet doi|truyen nhiem/, 'truyen-nhiem', 'Cơ sở truyền nhiễm (suy ra từ tên).'],
  [/huyet hoc|truyen mau/, 'huyet-hoc', 'Cơ sở huyết học (suy ra từ tên).'],
]

/** Chuyên khoa phổ biến thường có tại hầu hết bệnh viện đa khoa (điểm xếp dưới các BV đầu ngành/biên tập). */
const GENERAL_BV_SPECS = [
  'da-lieu',
  'rang-ham-mat',
  'tai-mui-hong',
  'mat',
  'tieu-hoa',
  'tim-mach',
  'ho-hap',
  'than-kinh',
  'xuong-khop',
  'noi-tiet',
  'than-tiet-nieu',
  'san-phu',
  'nhi',
  'lao-khoa',
]

/** Chuyên khoa ngoại trú cơ bản thường có ở phòng khám đa khoa / TTYT. */
const GENERAL_PK_SPECS = [
  'da-lieu',
  'rang-ham-mat',
  'tai-mui-hong',
  'mat',
  'tieu-hoa',
  'ho-hap',
  'xuong-khop',
  'noi-tiet',
  'nhi',
]

/** Cơ sở chuyên khoa đặc thù (không tự suy thêm các khoa đa khoa khác). */
const PURE_SPECIALTY_RE =
  /y hoc co truyen|y duoc hoc dan toc|dong y|nhi dong|tu du|phu san|tam than|phuc hoi chuc nang|\bphcn\b|ung buou|rang ham mat|\|mắt\||da lieu|tai mui hong|huyet hoc|truyen mau|nhiet doi|chan thuong|chinh hinh/

const wardById = (id: number) => WARDS[id]

function derivedSpecialties(f: BhytFacility): Record<string, SpecialtyScore> {
  const out: Record<string, SpecialtyScore> = {}
  // Hai dạng cùng lúc: bỏ dấu, và chữ thường có dấu bao bởi | để khớp từ nguyên vẹn.
  const folded = norm(f.name)
  const raw = '|' + f.name.toLowerCase().normalize('NFC').replace(/[\s,.;()\-–|]+/g, '|') + '|'
  for (const [re, id, why] of NAME_HINTS) {
    if (re.test(folded) || re.test(raw)) out[id] = { score: 62, badge: 'Có khoa', why }
  }
  const levelBonus = f.level === 'S' ? 14 : f.level === 'B' ? 8 : 0
  if (f.er) {
    out['cap-cuu'] = {
      score: 52 + levelBonus,
      badge: 'Có khoa',
      why: 'Ghi chú giờ khám có cấp cứu/trực 24/24.',
    }
  }
  if (f.type === 'bv' || f.type === 'pk') {
    out['da-khoa'] = {
      score: 46 + levelBonus + (f.type === 'bv' ? 6 : 0),
      badge: 'Có khoa',
      why: f.type === 'bv' ? 'Bệnh viện đa khoa.' : 'Phòng khám đa khoa.',
    }
  }

  // Bổ sung các chuyên khoa phổ biến cho bệnh viện đa khoa & phòng khám đa khoa
  // (điểm 38–60: luôn xếp SAU các bệnh viện đầu ngành & tuyến cuối trong directory.ts).
  const isPureSpecialty = PURE_SPECIALTY_RE.test(folded) || PURE_SPECIALTY_RE.test(raw)
  const looksGeneral =
    !isPureSpecialty && (f.type === 'bv' || f.type === 'pk' || f.type === 'ttyt')

  if (looksGeneral) {
    if (f.type === 'bv') {
      const score = f.level === 'S' ? 60 : f.level === 'B' ? 50 : 44
      const why =
        f.level === 'S'
          ? 'Bệnh viện đa khoa tuyến cuối, thường có phòng khám/khoa chuyên môn (nên xác nhận trước khi đến).'
          : 'Bệnh viện đa khoa, có tiếp nhận khám chuyên khoa phổ biến (nên liên hệ xác nhận lịch khoa).'
      for (const sid of GENERAL_BV_SPECS) {
        if (!out[sid]) out[sid] = { score, badge: 'Có khoa', why }
      }
      // Một số BV đa khoa hạng S/B có khoa điều trị/tầm soát ung bướu cơ bản
      if (f.level === 'S' && !out['ung-thu']) {
        out['ung-thu'] = {
          score: 58,
          badge: 'Có khoa',
          why: 'Bệnh viện đa khoa tuyến cuối, có thể hỗ trợ tầm soát/điều trị cơ bản hoặc chuyển tuyến.',
        }
      }
    } else {
      const score = f.type === 'ttyt' ? 40 : 38
      const why =
        f.type === 'ttyt'
          ? 'Trung tâm y tế đa khoa, khám ngoại trú cơ bản (liên hệ xác nhận chuyên khoa).'
          : 'Phòng khám đa khoa, khám ngoại trú cơ bản (liên hệ xác nhận chuyên khoa).'
      for (const sid of GENERAL_PK_SPECS) {
        if (!out[sid]) out[sid] = { score, badge: 'Có khoa', why }
      }
    }
  }
  return out
}

function buildPlaces(): Place[] {
  const dirByCode = new Map(DIRECTORY.filter((d) => d.bhytCode).map((d) => [d.bhytCode as string, d]))
  const places: Place[] = FACILITIES.map((f) => {
    const dir = dirByCode.get(f.code)
    const known = KNOWN_COORDS[f.code]
    return {
      id: f.code,
      name: f.name,
      address: f.address,
      wardId: f.wardId,
      ownership: f.ownership,
      type: f.type,
      level: f.level,
      status: f.status,
      bhyt: f,
      // Điểm biên tập (nếu có) ghi đè điểm suy ra từ tên / loại hình đa khoa.
      specialties: { ...derivedSpecialties(f), ...(dir?.specialties ?? {}) },
      inBhytList: true,
      coords: known?.coords,
    }
  })
  for (const d of DIRECTORY) {
    if (d.bhytCode) continue
    const known = KNOWN_COORDS[d.id]
    places.push({
      id: d.id,
      name: d.name,
      address: known?.address,
      area: d.area,
      ownership: d.ownership,
      type: 'bv',
      specialties: d.specialties,
      inBhytList: false,
      coords: known?.coords,
    })
  }
  return places
}

export const PLACES: Place[] = buildPlaces()
export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]))

export function wardName(id: number | undefined): string {
  return id === undefined ? '' : (wardById(id)?.fullName ?? '')
}

/** Tọa độ dùng tính khoảng cách: ưu tiên tọa độ thực, dự phòng tâm phường. */
export function placePoint(p: Place): [number, number] | undefined {
  if (p.coords) return p.coords
  if (p.wardId === undefined) return undefined
  return wardById(p.wardId)?.center
}

const wardOrderCache = new Map<string, number>()
;(() => {
  const counts = new Map<number, number>()
  for (const p of PLACES) {
    if (p.wardId === undefined || p.coords) continue
    const idx = counts.get(p.wardId) ?? 0
    wardOrderCache.set(p.id, idx)
    counts.set(p.wardId, idx + 1)
  }
})()

/** Tọa độ hiển thị trên bản đồ: rải đều theo xoắn ốc vàng quanh tâm phường nếu chưa có tọa độ riêng. */
export function placeMapPoint(p: Place): [number, number] | undefined {
  if (p.coords) return p.coords
  if (p.wardId === undefined) return undefined
  const c = wardById(p.wardId)?.center
  if (!c) return undefined
  const i = wardOrderCache.get(p.id) ?? 0
  const a = i * 2.39996
  const r = 0.0012 * Math.sqrt(i)
  return [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a)]
}
