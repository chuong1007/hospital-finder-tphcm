import { Cloud, Download } from 'lucide-react'
import { useMemo } from 'react'
import { PlaceCard } from '../components/PlaceCard'
import { PLACE_BY_ID, placePoint } from '../data/places'
import { km } from '../lib/geo'
import { addressLine, OWNERSHIP_LABEL } from '../lib/labels'
import type { ResultItem } from '../lib/search'
import { useNavigate } from '../router'
import { useApp } from '../store'

export function SavedView() {
  const saved = useApp((s) => s.saved)
  const notes = useApp((s) => s.notes)
  const setNote = useApp((s) => s.setNote)
  const origin = useApp((s) => s.origin)
  const setAuthOpen = useApp((s) => s.setAuthOpen)
  const navigate = useNavigate()

  const items = useMemo<ResultItem[]>(() => {
    const list = saved
      .map((id) => PLACE_BY_ID[id])
      .filter(Boolean)
      .map((p) => {
        const pt = origin ? placePoint(p) : undefined
        return {
          place: p,
          distanceKm: origin && pt ? km(origin.point, pt) : undefined,
        }
      })
    if (origin) list.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    return list
  }, [saved, origin])

  const exportSavedCsv = () => {
    const safe = (v: unknown) => '"' + String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"'
    const rows = [
      ['Mã / ID', 'Tên cơ sở', 'Công/tư', 'Địa chỉ', 'Ghi chú cá nhân'],
      ...items.map(({ place: p }) => [
        p.bhyt?.code ?? p.id,
        p.name,
        OWNERSHIP_LABEL[p.ownership],
        addressLine(p),
        notes[p.id] ?? '',
      ]),
    ]
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map(safe).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'benh-vien-da-luu.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <section className="stack" style={{ gap: 16 }}>
      <div className="row between">
        <div>
          <h1>Danh sách đã lưu ({items.length})</h1>
          <p className="sub" style={{ marginBottom: 0 }}>
            Lưu trên thiết bị này — bấm “Đồng bộ đám mây” để dùng chung trên điện thoại & máy tính.
          </p>
        </div>
        <div className="row">
          <button className="btn s" onClick={() => setAuthOpen(true)}>
            <Cloud /> Đồng bộ đám mây
          </button>
          {items.length > 0 && (
            <button className="btn s" onClick={exportSavedCsv}>
              <Download /> Xuất CSV
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card empty stack" style={{ justifyItems: 'center' }}>
          <p>Bạn chưa lưu bệnh viện nào.</p>
          <button className="btn p" onClick={() => navigate('find')}>
            Khám phá & lưu bệnh viện
          </button>
        </div>
      ) : (
        <div className="list">
          {items.map((it) => (
            <div key={it.place.id} className="stack" style={{ gap: 6 }}>
              <PlaceCard item={it} />
              <input
                className="inp"
                style={{ fontSize: 14, minHeight: 40 }}
                aria-label={`Ghi chú cho ${it.place.name}`}
                placeholder={`Ghi chú riêng cho ${it.place.name} (vd: Cho bé khám, gần công ty…)`}
                value={notes[it.place.id] ?? ''}
                maxLength={300}
                onChange={(e) => setNote(it.place.id, e.target.value)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
