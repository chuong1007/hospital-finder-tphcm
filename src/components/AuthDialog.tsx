import { ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useApp } from '../store'

/**
 * Quyền riêng tư & Dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP):
 * - Không yêu cầu đăng nhập; danh sách đã lưu, ghi chú và vị trí nằm hoàn toàn trên thiết bị.
 * - Có nút xóa toàn bộ dữ liệu cá nhân bất cứ lúc nào.
 */
export function AuthDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.authOpen)
  const setOpen = useApp((s) => s.setAuthOpen)
  const wipeLocalData = useApp((s) => s.wipeLocalData)
  const showToast = useApp((s) => s.showToast)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const deleteEverything = () => {
    if (
      !confirm(
        'Xóa toàn bộ danh sách đã lưu, ghi chú cá nhân, lịch sử tìm kiếm và vị trí trên thiết bị này?',
      )
    ) {
      return
    }
    wipeLocalData()
    showToast('Đã xóa toàn bộ dữ liệu cá nhân trên thiết bị.')
    setOpen(false)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="privacy-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}
    >
      <div className="sheet-grip" aria-hidden />
      <div className="stack">
        <h2 id="privacy-title" style={{ margin: 0 }}>
          Quyền riêng tư & Dữ liệu
        </h2>

        <div className="card stack">
          <div className="row">
            <ShieldCheck size={18} color="var(--ok)" />
            <b>Cam kết bảo mật & dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP)</b>
          </div>
          <ul className="meta" style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
            <li>
              Không cần tài khoản hay đăng nhập. Danh sách bệnh viện đã lưu, ghi chú riêng và lịch sử tìm kiếm được lưu
              trực tiếp trên trình duyệt của thiết bị này.
            </li>
            <li>
              Vị trí GPS chỉ dùng để tính khoảng cách và xác định phường ngay trên thiết bị, không lưu nhật ký theo dõi
              trên máy chủ.
            </li>
            <li>
              Khi bạn bấm “Báo sai”, chỉ nội dung góp ý và mã cơ sở được gửi ẩn danh để cập nhật dữ liệu.
            </li>
            <li>
              Thông tin xếp hạng chuyên khoa và ước tính chi phí BHYT chỉ mang tính tham khảo, không thay thế tư vấn y
              tế.
            </li>
          </ul>
          <div>
            <button type="button" className="btn s danger" onClick={deleteEverything}>
              <Trash2 /> Xóa toàn bộ dữ liệu cá nhân của tôi
            </button>
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
