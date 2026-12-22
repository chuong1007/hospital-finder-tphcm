import type { SpecialtyDef } from '../lib/types'

/**
 * Danh mục chuyên khoa + từ đồng nghĩa/triệu chứng để ô tìm kiếm "hiểu ý".
 * Alias được chuẩn hóa (bỏ dấu, chữ thường) khi dựng chỉ mục, nên có dấu hay không đều khớp.
 * Lưu ý: tránh alias 1 ký tự (ví dụ "k") để không khớp nhầm.
 */
export const SPECIALTIES: SpecialtyDef[] = [
  {
    id: 'ung-thu',
    name: 'Ung thư',
    emoji: '🎗️',
    aliases: ['ung thư', 'ung bướu', 'ung buou', 'u bướu', 'khối u', 'cancer', 'hóa trị', 'xạ trị', 'u ác tính', 'oncology'],
  },
  {
    id: 'rang-ham-mat',
    name: 'Răng Hàm Mặt',
    emoji: '🦷',
    aliases: ['răng', 'rang ham mat', 'răng hàm mặt', 'rhm', 'nha khoa', 'nhổ răng', 'niềng răng', 'trám răng', 'hàm mặt', 'implant', 'sâu răng'],
  },
  {
    id: 'tim-mach',
    name: 'Tim mạch',
    emoji: '🫀',
    aliases: ['tim', 'tim mạch', 'mạch vành', 'huyết áp', 'cao huyết áp', 'tăng huyết áp', 'nhồi máu cơ tim', 'cardio', 'rối loạn nhịp', 'đau thắt ngực', 'van tim', 'stent'],
  },
  {
    id: 'tieu-hoa',
    name: 'Tiêu hóa – Gan mật',
    emoji: '🫃',
    aliases: ['tiêu hóa', 'dạ dày', 'đại tràng', 'trực tràng', 'ruột', 'gan', 'mật', 'gan mật', 'nội soi', 'viêm loét', 'trào ngược', 'trĩ', 'đau bụng', 'viêm gan', 'tụy', 'tuỵ', 'ruột thừa'],
  },
  {
    id: 'ho-hap',
    name: 'Hô hấp – Phổi – Lao',
    emoji: '🫁',
    aliases: ['phổi', 'hô hấp', 'lao', 'hen', 'hen suyễn', 'copd', 'khó thở', 'viêm phổi', 'ho kéo dài', 'phế quản', 'tràn dịch màng phổi'],
  },
  {
    id: 'than-kinh',
    name: 'Thần kinh – Đột quỵ',
    emoji: '🧠',
    aliases: ['thần kinh', 'đột quỵ', 'tai biến', 'tai biến mạch máu não', 'động kinh', 'đau đầu', 'parkinson', 'sa sút trí tuệ', 'chóng mặt', 'tê bì', 'não', 'cột sống thần kinh'],
  },
  {
    id: 'xuong-khop',
    name: 'Cơ xương khớp – Chấn thương chỉnh hình',
    emoji: '🦴',
    aliases: ['xương khớp', 'cơ xương khớp', 'chấn thương', 'chỉnh hình', 'chấn thương chỉnh hình', 'gãy xương', 'cột sống', 'thoái hóa', 'gout', 'gút', 'thay khớp', 'đau lưng', 'thoát vị đĩa đệm', 'viêm khớp', 'loãng xương'],
  },
  {
    id: 'nhi',
    name: 'Nhi khoa',
    emoji: '🧒',
    aliases: ['nhi', 'nhi khoa', 'trẻ em', 'bé', 'sơ sinh', 'trẻ sơ sinh', 'con nít', 'bệnh viện nhi', 'nhi đồng'],
  },
  {
    id: 'san-phu',
    name: 'Sản phụ khoa',
    emoji: '🤰',
    aliases: ['sản phụ khoa', 'sản', 'phụ khoa', 'thai', 'mang thai', 'sinh con', 'hiếm muộn', 'vô sinh', 'ivf', 'phá thai', 'phụ nữ', 'khám thai', 'tử cung', 'buồng trứng'],
  },
  {
    id: 'mat',
    name: 'Mắt',
    emoji: '👁️',
    aliases: ['mắt', 'nhãn khoa', 'cận thị', 'đục thủy tinh thể', 'cườm', 'võng mạc', 'glaucoma', 'viêm kết mạc', 'lasik', 'đau mắt'],
  },
  {
    id: 'tai-mui-hong',
    name: 'Tai Mũi Họng',
    emoji: '👂',
    aliases: ['tai mũi họng', 'tmh', 'tai', 'mũi', 'họng', 'xoang', 'viêm xoang', 'viêm họng', 'amidan', 'điếc', 'ù tai', 'viêm tai giữa', 'ngáy'],
  },
  {
    id: 'da-lieu',
    name: 'Da liễu',
    emoji: '🧴',
    aliases: ['da liễu', 'da', 'mụn', 'nấm da', 'dị ứng', 'viêm da', 'vảy nến', 'chàm', 'eczema', 'mề đay', 'ghẻ', 'bệnh xã hội', 'lang ben', 'hói'],
  },
  {
    id: 'than-tiet-nieu',
    name: 'Thận – Tiết niệu',
    emoji: '💧',
    aliases: ['thận', 'tiết niệu', 'sỏi thận', 'sỏi', 'tuyến tiền liệt', 'tiền liệt tuyến', 'chạy thận', 'lọc máu', 'bàng quang', 'nam khoa', 'tiểu buốt', 'tiểu máu', 'suy thận'],
  },
  {
    id: 'noi-tiet',
    name: 'Nội tiết – Đái tháo đường',
    emoji: '🩸',
    aliases: ['nội tiết', 'tiểu đường', 'đái tháo đường', 'tuyến giáp', 'bướu cổ', 'cường giáp', 'béo phì', 'rối loạn chuyển hóa', 'mỡ máu'],
  },
  {
    id: 'tam-than',
    name: 'Tâm thần – Tâm lý',
    emoji: '🧘',
    aliases: ['tâm thần', 'tâm lý', 'trầm cảm', 'mất ngủ', 'lo âu', 'stress', 'tự kỷ', 'rối loạn lo âu', 'nghiện'],
  },
  {
    id: 'yhct',
    name: 'Y học cổ truyền',
    emoji: '🌿',
    aliases: ['y học cổ truyền', 'đông y', 'châm cứu', 'thuốc nam', 'bấm huyệt', 'yhct', 'xoa bóp', 'cổ truyền'],
  },
  {
    id: 'phcn',
    name: 'Phục hồi chức năng',
    emoji: '🏃',
    aliases: ['phục hồi chức năng', 'phcn', 'vật lý trị liệu', 'tập vật lý trị liệu', 'liệt', 'sau đột quỵ', 'sau phẫu thuật', 'bệnh nghề nghiệp'],
  },
  {
    id: 'truyen-nhiem',
    name: 'Truyền nhiễm – Nhiệt đới',
    emoji: '🦠',
    aliases: ['truyền nhiễm', 'nhiệt đới', 'sốt xuất huyết', 'hiv', 'aids', 'covid', 'sốt rét', 'tay chân miệng', 'viêm gan b', 'dại', 'bệnh nhiệt đới'],
  },
  {
    id: 'huyet-hoc',
    name: 'Huyết học – Truyền máu',
    emoji: '🩸',
    aliases: ['huyết học', 'truyền máu', 'thiếu máu', 'bạch cầu', 'ung thư máu', 'leukemia', 'hemophilia', 'hiến máu', 'rối loạn đông máu', 'thalassemia'],
  },
  {
    id: 'lao-khoa',
    name: 'Lão khoa',
    emoji: '👴',
    aliases: ['lão khoa', 'người già', 'người cao tuổi', 'cao tuổi', 'lão', 'ông bà'],
  },
  {
    id: 'cap-cuu',
    name: 'Cấp cứu – Hồi sức',
    emoji: '🚑',
    aliases: ['cấp cứu', 'hồi sức', 'cap cuu', '115', 'tai nạn', 'ngộ độc', 'chấn thương nặng', 'bỏng', 'ngừng tim', 'icu'],
  },
  {
    id: 'da-khoa',
    name: 'Đa khoa – Khám tổng quát',
    emoji: '🏥',
    aliases: ['đa khoa', 'khám tổng quát', 'tổng quát', 'khám sức khỏe', 'nội khoa', 'khám bệnh'],
  },
]

export const SPECIALTY_BY_ID: Record<string, SpecialtyDef> = Object.fromEntries(
  SPECIALTIES.map((s) => [s.id, s]),
)

/** Chuyên khoa hiển thị ở lưới "Phổ biến" trên màn hình tìm kiếm. */
export const POPULAR_SPECIALTIES = [
  'ung-thu',
  'rang-ham-mat',
  'tim-mach',
  'tieu-hoa',
  'ho-hap',
  'nhi',
  'san-phu',
  'xuong-khop',
  'mat',
  'tai-mui-hong',
  'da-lieu',
  'than-kinh',
]
