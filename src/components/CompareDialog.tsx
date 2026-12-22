import { useEffect, useRef } from 'react'
import { PLACE_BY_ID, placePoint } from '../data/places'
import { km } from '../lib/geo'
import { getOpenStatus } from '../lib/hours'
import { addressLine, fmtKm, LEVEL_LABEL, OWNERSHIP_LABEL, STATUS_LABEL } from '../lib/labels'
import type { Place } from '../lib/types'
import { useApp } from '../store'

export function CompareDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.compareOpen)
  const setOpen = useApp((s) => s.setCompareOpen)
  const ids = useApp((s) => s.compare)
  const clearCompare = useApp((s) => s.clearCompare)
  const origin = useApp((s) => s.origin)

  const list = ids.map((id) => PLACE_BY_ID[id]).filter(Boolean) as Place[]

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && list.length >= 2 && !d.open) d.showModal()
    if ((!open || list.length < 2) && d.open) d.close()
  }, [open, list.length])

  const distStr = (p: Place) => {
    if (!origin) return 'Chưa chọn vị trí'
    const pt = placePoint(p)
    return pt ? fmtKm(km(origin.point, pt)) : '–'
  }

  const rows: [string, (p: Place) => string][] = [
    ['Công / tư', (p) => OWNERSHIP_LABEL[p.ownership]],
    ['Cấp chuyên môn', (p) => (p.level ? LEVEL_LABEL[p.level] : 'Chuyên khoa / chuyển tuyến')],
    ['Đăng ký BHYT', (p) => (p.status ? STATUS_LABEL[p.status] : 'Khám theo giấy chuyển tuyến')],
    ['Trạng thái hiện tại', (p) => getOpenStatus(p).label],
    ['Độ tuổi', (p) => (p.bhyt?.minAge ? `Không nhận dưới ${p.bhyt.minAge} tuổi` : 'Không ghi giới hạn')],
    ['Điều kiện riêng', (p) => p.bhyt?.conditions.join('; ') || '–'],
    ['Khoảng cách', distStr],
    ['Địa chỉ', addressLine],
    ['Giờ khám ghi nhận', (p) => p.bhyt?.hours ?? 'Giờ hành chính (tham khảo bệnh viện)'],
  ]

  return (
    <dialog
      ref={ref}
      className="wide"
      aria-labelledby="cmp-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}
    >
      <div className="sheet-grip" aria-hidden />
      <div className="row between" style={{ marginBottom: 12 }}>
        <h2 id="cmp-title" style={{ margin: 0 }}>
          So sánh {list.length} cơ sở
        </h2>
        <div className="row">
          <button className="btn s" onClick={clearCompare}>
            Xóa danh sách
          </button>
          <button className="btn s p" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      </div>
      {list.length >= 2 && (
        <div className="tbl">
          <table style={{ minWidth: list.length * 220 + 130 }}>
            <thead>
              <tr>
                <th>Tiêu chí</th>
                {list.map((p) => (
                  <th key={p.id}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, fn]) => (
                <tr key={label}>
                  <th>{label}</th>
                  {list.map((p) => (
                    <td key={p.id} style={{ whiteSpace: 'pre-line' }}>
                      {fn(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </dialog>
  )
}
