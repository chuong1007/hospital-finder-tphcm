import { GitCompare, X } from 'lucide-react'
import { PLACE_BY_ID } from '../data/places'
import { useApp } from '../store'

/**
 * Khay So sánh nổi toàn cục: hiển thị ở MỌI trang (Tìm kiếm, Gợi ý chọn nơi KCB, Đã lưu)
 * ngay khi người dùng bấm chọn ít nhất 1 cơ sở để so sánh.
 */
export function CompareTray() {
  const compare = useApp((s) => s.compare)
  const toggleCompare = useApp((s) => s.toggleCompare)
  const clearCompare = useApp((s) => s.clearCompare)
  const setCompareOpen = useApp((s) => s.setCompareOpen)

  if (!compare.length) return null

  const places = compare.map((id) => PLACE_BY_ID[id]).filter(Boolean)

  return (
    <div className="compare-tray card" role="region" aria-label="Danh sách đang so sánh">
      <div className="row" style={{ gap: 8, flex: '1 1 240px', minWidth: 0 }}>
        <GitCompare size={18} color="var(--brand)" aria-hidden />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>
            Đang chọn {places.length}/3 cơ sở để so sánh
          </div>
          <div className="chip-row" style={{ marginTop: 4, gap: 6 }}>
            {places.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                style={{ minHeight: 26, fontSize: 12, padding: '0 8px' }}
                title={`Bỏ ${p.name}`}
                onClick={() => toggleCompare(p.id)}
              >
                <span style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {p.name}
                </span>
                <X size={12} />
              </button>
            ))}
            {places.length === 1 && (
              <span className="meta" style={{ alignSelf: 'center' }}>
                → chọn thêm 1–2 nơi nữa
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="row" style={{ flex: 'none' }}>
        <button type="button" className="btn s" onClick={clearCompare}>
          Xóa chọn
        </button>
        <button
          type="button"
          className="btn s p"
          disabled={places.length < 2}
          onClick={() => setCompareOpen(true)}
        >
          So sánh ngay ({places.length})
        </button>
      </div>
    </div>
  )
}
