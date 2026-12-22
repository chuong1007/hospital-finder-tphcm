import type { DirectoryEntry, Ownership, SpecialtyScore } from '../lib/types'

/**
 * THƯ MỤC BỆNH VIỆN & CHUYÊN KHOA (dữ liệu biên tập).
 *
 * - Danh sách BHXH chỉ gồm cơ sở đăng ký KCB ban đầu nên thiếu nhiều bệnh viện chuyên khoa tuyến cuối.
 *   Tệp này bổ sung các bệnh viện đó và gắn điểm chuyên khoa cho cả những cơ sở đã có trong danh sách BHXH
 *   (liên kết qua `bhytCode`).
 * - Điểm 0–100 là điểm BIÊN TẬP dựa trên vai trò đầu ngành/tuyến cuối, quy mô và năng lực chuyên khoa,
 *   vai trò đào tạo. KHÔNG phải xếp hạng chính thức của cơ quan nhà nước và CHƯA đối chiếu từng nguồn chính thức
 *   (`verified: false` ở mức dự án). Cần rà soát định kỳ.
 * - Không nhận quảng cáo/xếp hạng trả tiền. Thay đổi điểm phải kèm lý do trong commit.
 * - Địa chỉ chi tiết và tọa độ sẽ được bổ sung bằng script geocode + kiểm tra tay (giai đoạn sau).
 */
export const DIRECTORY_DATA_VERSION = '2026-12-draft-1'

function badgeFor(score: number): string {
  if (score >= 92) return 'Đầu ngành'
  if (score >= 84) return 'Tuyến cuối'
  if (score >= 72) return 'Chuyên khoa mạnh'
  return 'Có khoa'
}

const s = (score: number, why: string): SpecialtyScore => ({ score, badge: badgeFor(score), why })

const WHY = {
  specialtyHospital: (field: string) => `Bệnh viện chuyên khoa ${field} của khu vực, tiếp nhận ca chuyển tuyến.`,
  topGeneral: 'Bệnh viện đa khoa tuyến cuối, có khoa/trung tâm chuyên sâu.',
  generalStrong: 'Bệnh viện đa khoa lớn, có khoa chuyên sâu.',
  training: 'Bệnh viện thực hành của trường đại học Y, có đào tạo và kỹ thuật chuyên sâu.',
  privateBig: 'Bệnh viện tư nhân quy mô lớn, có trung tâm chuyên khoa.',
}

function entry(
  id: string,
  name: string,
  area: string,
  ownership: Ownership,
  kind: DirectoryEntry['kind'],
  specialties: Record<string, SpecialtyScore>,
  bhytCode?: string,
): DirectoryEntry {
  return { id, bhytCode, name, area, ownership, kind, specialties }
}

export const DIRECTORY: DirectoryEntry[] = [
  // ── Bệnh viện chuyên khoa công lập (không có trong danh sách đăng ký ban đầu) ──
  entry('dir-ung-buou', 'Bệnh viện Ung Bướu TP.HCM', 'Bình Thạnh (cũ), TP.HCM', 'P', 'specialty', {
    'ung-thu': s(98, WHY.specialtyHospital('ung bướu')),
    'huyet-hoc': s(60, 'Điều trị các bệnh ung thư liên quan đến máu ở mức hỗ trợ.'),
  }),
  entry('dir-ung-buou-2', 'Bệnh viện Ung Bướu TP.HCM – Cơ sở 2', 'Thủ Đức (cũ), TP.HCM', 'P', 'specialty', {
    'ung-thu': s(90, 'Cơ sở 2 của bệnh viện ung bướu, phục vụ khu vực phía Đông.'),
  }),
  entry('dir-rhm', 'Bệnh viện Răng Hàm Mặt TP.HCM', 'Quận 1 (cũ), TP.HCM', 'P', 'specialty', {
    'rang-ham-mat': s(96, WHY.specialtyHospital('răng hàm mặt')),
  }),
  entry('dir-rhm-tw', 'Bệnh viện Răng Hàm Mặt Trung ương TP.HCM', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'rang-ham-mat': s(94, 'Bệnh viện răng hàm mặt tuyến trung ương tại TP.HCM.'),
  }),
  entry('dir-pnt', 'Bệnh viện Phạm Ngọc Thạch', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'ho-hap': s(97, 'Bệnh viện chuyên khoa lao và bệnh phổi, đầu ngành hô hấp – lao của khu vực.'),
  }),
  entry('dir-mat', 'Bệnh viện Mắt TP.HCM', 'Quận 3 (cũ), TP.HCM', 'P', 'specialty', {
    mat: s(96, WHY.specialtyHospital('mắt')),
  }),
  entry('dir-da-lieu', 'Bệnh viện Da Liễu TP.HCM', 'Quận 3 (cũ), TP.HCM', 'P', 'specialty', {
    'da-lieu': s(97, WHY.specialtyHospital('da liễu')),
  }),
  entry('dir-tmh', 'Bệnh viện Tai Mũi Họng TP.HCM', 'Quận 3 (cũ), TP.HCM', 'P', 'specialty', {
    'tai-mui-hong': s(96, WHY.specialtyHospital('tai mũi họng')),
  }),
  entry('dir-hung-vuong', 'Bệnh viện Hùng Vương', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'san-phu': s(94, WHY.specialtyHospital('sản phụ khoa')),
  }),
  entry('dir-tu-du', 'Bệnh viện Từ Dũ', 'Quận 1 (cũ), TP.HCM', 'P', 'specialty', {
    'san-phu': s(98, 'Bệnh viện sản phụ khoa lớn, đầu ngành sản – sơ sinh – hiếm muộn của khu vực.'),
    nhi: s(66, 'Có khoa sơ sinh kèm theo chuyên khoa sản.'),
  }),
  entry('dir-nhi-dong-1', 'Bệnh viện Nhi Đồng 1', 'Quận 10 (cũ), TP.HCM', 'P', 'specialty', {
    nhi: s(98, 'Bệnh viện nhi tuyến cuối cho khu vực phía Nam.'),
  }),
  entry('dir-nhi-dong-2', 'Bệnh viện Nhi Đồng 2', 'Quận 1 (cũ), TP.HCM', 'P', 'specialty', {
    nhi: s(94, 'Bệnh viện nhi tuyến cuối, tiếp nhận ca chuyển tuyến.'),
  }),
  entry('dir-ctch', 'Bệnh viện Chấn thương Chỉnh hình TP.HCM', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'xuong-khop': s(96, WHY.specialtyHospital('chấn thương chỉnh hình')),
    phcn: s(78, 'Có phục hồi chức năng sau chấn thương, phẫu thuật.'),
  }),
  entry('dir-vien-tim', 'Viện Tim TP.HCM', 'TP.HCM', 'P', 'specialty', {
    'tim-mach': s(94, 'Cơ sở chuyên sâu tim mạch, can thiệp và phẫu thuật tim.'),
  }),
  entry('dir-nhiet-doi', 'Bệnh viện Bệnh Nhiệt đới TP.HCM', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'truyen-nhiem': s(97, 'Bệnh viện đầu ngành truyền nhiễm – nhiệt đới của khu vực.'),
    'tieu-hoa': s(66, 'Điều trị viêm gan và bệnh gan do nhiễm trùng.'),
  }),
  entry('dir-huyet-hoc', 'Bệnh viện Truyền máu Huyết học', 'Quận 5 (cũ), TP.HCM', 'P', 'specialty', {
    'huyet-hoc': s(97, WHY.specialtyHospital('huyết học – truyền máu')),
  }),
  entry('dir-tam-than', 'Bệnh viện Tâm thần TP.HCM', 'TP.HCM', 'P', 'specialty', {
    'tam-than': s(94, WHY.specialtyHospital('tâm thần')),
  }),
  entry('dir-binh-dan', 'Bệnh viện Bình Dân', 'Quận 3 (cũ), TP.HCM', 'P', 'specialty', {
    'than-tiet-nieu': s(96, 'Bệnh viện đầu ngành tiết niệu – thận – nam khoa của khu vực.'),
    'ung-thu': s(76, 'Điều trị ung thư hệ tiết niệu và ngoại khoa tổng hợp.'),
    'tieu-hoa': s(74, 'Có ngoại tiêu hóa.'),
  }),

  // ── Bệnh viện trong danh sách BHXH: bổ sung điểm chuyên khoa ──
  entry(
    '79-048',
    'Bệnh viện Chợ Rẫy',
    'Quận 5 (cũ), TP.HCM',
    'P',
    'general',
    {
      'ung-thu': s(93, 'Có trung tâm ung bướu, y học hạt nhân; tuyến cuối chuyển ca khó.'),
      'tieu-hoa': s(94, WHY.topGeneral),
      'tim-mach': s(94, WHY.topGeneral),
      'than-kinh': s(95, 'Tuyến cuối thần kinh – đột quỵ, phẫu thuật thần kinh.'),
      'xuong-khop': s(92, 'Tuyến cuối chấn thương – chỉnh hình, đa chấn thương.'),
      'than-tiet-nieu': s(92, 'Có thận nhân tạo, ghép thận, tiết niệu.'),
      'ho-hap': s(90, WHY.topGeneral),
      'huyet-hoc': s(88, WHY.topGeneral),
      'noi-tiet': s(88, WHY.topGeneral),
      'cap-cuu': s(96, 'Trung tâm cấp cứu – hồi sức tuyến cuối.'),
      'tai-mui-hong': s(82, WHY.topGeneral),
      mat: s(76, WHY.topGeneral),
      'rang-ham-mat': s(76, WHY.topGeneral),
      'da-lieu': s(70, 'Có khoa da liễu trong bệnh viện đa khoa.'),
      'truyen-nhiem': s(74, 'Có khoa bệnh nhiệt đới.'),
      'da-khoa': s(95, WHY.topGeneral),
    },
    '79-048',
  ),
  entry(
    '79-431',
    'Bệnh viện Đại học Y Dược TP.HCM',
    'TP.HCM',
    'P',
    'general',
    {
      'tieu-hoa': s(90, WHY.training),
      'tim-mach': s(88, WHY.training),
      'ung-thu': s(86, WHY.training),
      'noi-tiet': s(90, WHY.training),
      'than-kinh': s(85, WHY.training),
      'xuong-khop': s(82, WHY.training),
      'than-tiet-nieu': s(84, WHY.training),
      'ho-hap': s(84, WHY.training),
      'san-phu': s(80, WHY.training),
      mat: s(80, WHY.training),
      'rang-ham-mat': s(80, WHY.training),
      'tai-mui-hong': s(78, WHY.training),
      'da-lieu': s(76, WHY.training),
      'huyet-hoc': s(80, WHY.training),
      'cap-cuu': s(84, WHY.training),
      'da-khoa': s(90, WHY.training),
    },
    '79-431',
  ),
  entry(
    '79-030',
    'Bệnh viện Nhân Dân Gia Định',
    'Bình Thạnh (cũ), TP.HCM',
    'P',
    'general',
    {
      'xuong-khop': s(86, 'Bệnh viện tuyến cuối, mạnh về chấn thương – chỉnh hình.'),
      'than-kinh': s(86, WHY.topGeneral),
      'tim-mach': s(82, WHY.topGeneral),
      'tieu-hoa': s(82, WHY.topGeneral),
      'ung-thu': s(74, WHY.generalStrong),
      'ho-hap': s(76, WHY.generalStrong),
      'cap-cuu': s(86, WHY.topGeneral),
      'da-khoa': s(88, WHY.topGeneral),
    },
    '79-030',
  ),
  entry(
    '79-024',
    'Bệnh viện Nhân Dân 115',
    'Quận 10 (cũ), TP.HCM',
    'P',
    'general',
    {
      'than-kinh': s(92, 'Bệnh viện tuyến cuối, có đơn vị đột quỵ và phẫu thuật thần kinh.'),
      'tim-mach': s(82, WHY.topGeneral),
      'cap-cuu': s(90, 'Bệnh viện cấp cứu tuyến cuối, tiếp nhận nhiều ca nặng.'),
      'xuong-khop': s(80, WHY.generalStrong),
      'tieu-hoa': s(76, WHY.generalStrong),
      'da-khoa': s(86, WHY.topGeneral),
    },
    '79-024',
  ),
  entry(
    '79-025',
    'Bệnh viện Thống Nhất',
    'Tân Bình (cũ), TP.HCM',
    'P',
    'general',
    {
      'lao-khoa': s(95, 'Bệnh viện đa khoa mạnh về chăm sóc người cao tuổi.'),
      'tim-mach': s(82, WHY.generalStrong),
      'than-kinh': s(80, WHY.generalStrong),
      'da-khoa': s(84, WHY.topGeneral),
    },
    '79-025',
  ),
  entry(
    '79-034',
    'Bệnh viện 175',
    'Gò Vấp (cũ), TP.HCM',
    'P',
    'general',
    {
      'xuong-khop': s(82, WHY.generalStrong),
      'tim-mach': s(78, WHY.generalStrong),
      'tieu-hoa': s(78, WHY.generalStrong),
      'ung-thu': s(70, WHY.generalStrong),
      'cap-cuu': s(80, WHY.topGeneral),
      'da-khoa': s(84, WHY.topGeneral),
    },
    '79-034',
  ),
  entry('79-013', 'Bệnh viện Nguyễn Tri Phương', 'Quận 5 (cũ), TP.HCM', 'P', 'general', {
    'lao-khoa': s(74, 'Bệnh viện đa khoa tuyến cuối, tiếp nhận nhiều bệnh nhân cao tuổi.'),
    'cap-cuu': s(78, WHY.topGeneral),
    'da-khoa': s(80, WHY.topGeneral),
  }, '79-013'),
  entry('79-014', 'Bệnh viện Nguyễn Trãi', 'Quận 5 (cũ), TP.HCM', 'P', 'general', {
    'cap-cuu': s(78, WHY.topGeneral),
    'da-khoa': s(80, WHY.topGeneral),
  }, '79-014'),
  entry('79-026', 'Bệnh viện Trưng Vương', 'Quận 5 (cũ), TP.HCM', 'P', 'general', {
    'cap-cuu': s(76, WHY.topGeneral),
    'da-khoa': s(78, WHY.topGeneral),
  }, '79-026'),
  entry('79-075', 'Bệnh viện Lê Văn Thịnh', 'Thủ Đức (cũ), TP.HCM', 'P', 'general', {
    'cap-cuu': s(76, WHY.topGeneral),
    'da-khoa': s(78, WHY.topGeneral),
  }, '79-075'),
  entry('79-037', 'Bệnh viện đa khoa Thủ Đức', 'Thủ Đức (cũ), TP.HCM', 'P', 'general', {
    'cap-cuu': s(76, WHY.topGeneral),
    'da-khoa': s(78, WHY.topGeneral),
  }, '79-037'),
  entry('79-532', 'Bệnh viện Nhi Đồng Thành Phố', 'TP.HCM', 'P', 'specialty', {
    nhi: s(90, 'Bệnh viện nhi tuyến cuối của thành phố.'),
  }, '79-532'),
  entry('79-831', 'Bệnh viện Từ Dũ – Cơ sở 2', 'TP.HCM', 'P', 'specialty', {
    'san-phu': s(86, 'Cơ sở 2 của bệnh viện sản phụ khoa Từ Dũ.'),
  }, '79-831'),
  entry('79-424', 'Bệnh viện Y học cổ truyền', 'TP.HCM', 'P', 'specialty', {
    yhct: s(95, WHY.specialtyHospital('y học cổ truyền')),
    phcn: s(76, 'Kết hợp châm cứu, vật lý trị liệu, phục hồi chức năng.'),
  }, '79-424'),
  entry('79-426', 'Viện Y Dược học dân tộc', 'TP.HCM', 'P', 'specialty', {
    yhct: s(93, 'Viện y dược học cổ truyền tuyến trung ương/khu vực.'),
    phcn: s(74, 'Có phục hồi chức năng bằng y học cổ truyền.'),
  }, '79-426'),
  entry('79-461', 'Bệnh viện Chỉnh hình và Phục hồi chức năng TP.HCM', 'TP.HCM', 'P', 'specialty', {
    phcn: s(92, WHY.specialtyHospital('chỉnh hình – phục hồi chức năng')),
    'xuong-khop': s(82, 'Chuyên khoa chỉnh hình và phục hồi chức năng.'),
  }, '79-461'),
  entry('79-020', 'Bệnh viện Phục hồi chức năng – Điều trị bệnh nghề nghiệp', 'TP.HCM', 'P', 'specialty', {
    phcn: s(88, WHY.specialtyHospital('phục hồi chức năng – bệnh nghề nghiệp')),
  }, '79-020'),

  // ── Bệnh viện tư nhân lớn (xếp theo năng lực chuyên môn; thường ngoài BHYT hoặc chi phí cao) ──
  entry('dir-tam-duc', 'Bệnh viện Tim Tâm Đức', 'Quận 7 (cũ), TP.HCM', 'T', 'specialty', {
    'tim-mach': s(92, 'Bệnh viện tư nhân chuyên sâu tim mạch.'),
  }),
  entry(
    '79-669',
    'Bệnh viện đa khoa Tâm Anh TP.HCM',
    'TP.HCM',
    'T',
    'general',
    {
      'tim-mach': s(88, WHY.privateBig),
      'tieu-hoa': s(86, WHY.privateBig),
      'ung-thu': s(84, WHY.privateBig),
      'san-phu': s(84, WHY.privateBig),
      'xuong-khop': s(80, WHY.privateBig),
      'da-khoa': s(86, WHY.privateBig),
    },
    '79-669',
  ),
  entry(
    '79-525',
    'Bệnh viện đa khoa quốc tế Vinmec Central Park',
    'Bình Thạnh (cũ), TP.HCM',
    'T',
    'general',
    {
      nhi: s(84, WHY.privateBig),
      'tim-mach': s(82, WHY.privateBig),
      'san-phu': s(82, WHY.privateBig),
      'ung-thu': s(80, WHY.privateBig),
      'da-khoa': s(84, WHY.privateBig),
    },
    '79-525',
  ),
  entry(
    '79-509',
    'Bệnh viện Việt Pháp (FV)',
    'Quận 7 (cũ), TP.HCM',
    'T',
    'general',
    {
      'tim-mach': s(84, WHY.privateBig),
      'xuong-khop': s(84, WHY.privateBig),
      'san-phu': s(82, WHY.privateBig),
      'ung-thu': s(78, WHY.privateBig),
      'da-khoa': s(84, WHY.privateBig),
    },
    '79-509',
  ),
  entry(
    '79-071',
    'Bệnh viện Hoàn Mỹ Sài Gòn',
    'Phú Nhuận (cũ), TP.HCM',
    'T',
    'general',
    {
      'ung-thu': s(78, WHY.privateBig),
      'tim-mach': s(78, WHY.privateBig),
      'san-phu': s(76, WHY.privateBig),
      'da-khoa': s(80, WHY.privateBig),
    },
    '79-071',
  ),
]
