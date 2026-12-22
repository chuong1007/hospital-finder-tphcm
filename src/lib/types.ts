export type Level = 'D' | 'B' | 'S' | 'K'
export type RegStatus = 'new' | 'renew' | 'special'
export type FacilityType = 'bv' | 'pk' | 'tram' | 'ttyt' | 'khac'
export type Ownership = 'P' | 'T' | 'U'

/** Bản ghi gốc trong danh sách BHXH (cơ sở KCB ban đầu). */
export interface BhytFacility {
  code: string
  order: number
  name: string
  address: string
  wardId: number
  level: Level
  status: RegStatus
  minAge: number
  registration: string[]
  hours: string
  type: FacilityType
  er: boolean
  sunday: boolean
  conditions: string[]
  ownership: Ownership
}

export interface Ward {
  id: number
  name: string
  fullName: string
  center: [number, number]
}

export interface SpecialtyDef {
  id: string
  name: string
  /** Từ đồng nghĩa / viết tắt / triệu chứng liên quan (có dấu cũng được, sẽ chuẩn hóa). */
  aliases: string[]
  emoji: string
}

export interface SpecialtyScore {
  /** 0–100, điểm biên tập (không phải xếp hạng chính thức). */
  score: number
  /** Nhãn hiển thị: Đầu ngành, Tuyến cuối, Chuyên khoa mạnh, Có khoa… */
  badge: string
  why: string
}

/** Bệnh viện trong thư mục chuyên khoa. */
export interface DirectoryEntry {
  /** Mã nội bộ, hoặc mã BHXH nếu trùng với danh sách BHYT (ví dụ 79-048). */
  id: string
  bhytCode?: string
  name: string
  /** Mô tả khu vực. Địa chỉ chi tiết sẽ được xác minh và bổ sung bằng script geocode. */
  area: string
  ownership: Ownership
  kind: 'specialty' | 'general'
  specialties: Record<string, SpecialtyScore>
}

/** Mô hình thống nhất cho mọi nơi có thể tìm thấy trong app. */
export interface Place {
  /** Khóa duy nhất (mã BHXH hoặc id thư mục). */
  id: string
  name: string
  /** Địa chỉ chi tiết nếu có. */
  address?: string
  /** Khu vực hiển thị khi chưa có địa chỉ chi tiết. */
  area?: string
  wardId?: number
  ownership: Ownership
  type?: FacilityType
  /** Cấp chuyên môn theo BHXH, chỉ có khi nằm trong danh sách BHYT. */
  level?: Level
  status?: RegStatus
  bhyt?: BhytFacility
  specialties: Record<string, SpecialtyScore>
  /** Nằm trong danh sách đăng ký KCB ban đầu của BHXH? */
  inBhytList: boolean
  /** Tọa độ thực [lat, lon] nếu đã biết chính xác. */
  coords?: [number, number]
}

export interface Origin {
  point: [number, number]
  label: string
  wardId: number
  approx: boolean
}
