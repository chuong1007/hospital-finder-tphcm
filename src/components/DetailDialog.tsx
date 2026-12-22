import { Bookmark, BookmarkCheck, Calculator, Copy, Flag, Navigation } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PLACE_BY_ID, wardName } from '../data/places'
import { SPECIALTY_BY_ID } from '../data/specialties'
import { formatHoursText } from '../lib/hours'
import { addressLine, directionsUrl, fmtKm } from '../lib/labels'
import { referralOptions } from '../lib/referral'
import { submitFacilityFeedback } from '../lib/supabase'
import { useNavigate } from '../router'
import { useApp } from '../store'
import { LeaderBadge, LevelBadge, OwnershipBadge, PlaceBadges } from './PlaceBadges'

/** Hộp thoại chi tiết: modal trên desktop, bottom sheet trên điện thoại. */
export function DetailDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const detailId = useApp((s) => s.detailId)
  const openDetail = useApp((s) => s.openDetail)
  const origin = useApp((s) => s.origin)
  const saved = useApp((s) => (detailId ? s.saved.includes(detailId) : false))
  const note = useApp((s) => (detailId ? (s.notes[detailId] ?? '') : ''))
  const setNote = useApp((s) => s.setNote)
  const toggleSaved = useApp((s) => s.toggleSaved)
  const showToast = useApp((s) => s.showToast)
  const navigate = useNavigate()
  const place = detailId ? PLACE_BY_ID[detailId] : undefined

  const [reportOpen, setReportOpen] = useState(false)
  const [reportText, setReportText] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (place && !d.open) {
      d.showModal()
      d.scrollTop = 0
      setReportOpen(false)
      setReportText('')
    }
    if (!place && d.open) d.close()
  }, [place])

  const copy = async () => {
    if (!place) return
    const text = addressLine(place)
    try {
      await navigator.clipboard.writeText(text)
      showToast('Đã chép địa chỉ.')
    } catch {
      showToast(text)
    }
  }

  const sendReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!place) return
    setSending(true)
    const res = await submitFacilityFeedback({
      facilityId: place.id,
      message: reportText,
    })
    setSending(false)
    if (res.ok) {
      showToast('Cảm ơn bạn đã gửi góp ý cập nhật thông tin!')
      setReportOpen(false)
      setReportText('')
    } else {
      showToast(res.error ?? 'Chưa gửi được góp ý.')
    }
  }

  const specs = place
    ? Object.entries(place.specialties)
        .filter(([id, s]) => id !== 'da-khoa' && id !== 'cap-cuu' && s.score >= 60)
        .sort((a, b) => b[1].score - a[1].score)
        .slice(0, 8)
    : []
  const refs = place && !place.inBhytList && origin ? referralOptions(origin) : []
  const f = place?.bhyt

  return (
    <dialog
      ref={ref}
      aria-labelledby="detail-title"
      onClose={() => openDetail(null)}
      onClick={(e) => e.target === ref.current && openDetail(null)}
    >
      <div className="sheet-grip" aria-hidden />
      {place && (
        <div className="stack">
          <div>
            <div className="row" style={{ gap: 6, alignItems: 'center', marginBottom: 8 }}>
              <h2 id="detail-title" style={{ margin: 0 }}>
                {place.name}
              </h2>
              <OwnershipBadge ownership={place.ownership} />
              {place.level && <LevelBadge level={place.level} />}
              {Object.values(place.specialties).some((s) => s.badge === 'Đầu ngành') && <LeaderBadge />}
            </div>
            <PlaceBadges place={place} hideLevel={Boolean(place.level)} />
          </div>
          <p>{addressLine(place)}</p>
          <p className="meta">
            {f ? `Mã cơ sở ${f.code} · ${wardName(place.wardId)}` : 'Không thuộc danh sách đăng ký KCB ban đầu của BHXH'}
          </p>

          {specs.length > 0 && (
            <div>
              <p>
                <b>Chuyên khoa nổi bật</b>
              </p>
              <div className="chip-row" style={{ marginTop: 8 }}>
                {specs.map(([id, s]) => (
                  <button
                    key={id}
                    className="chip"
                    title={s.why}
                    onClick={() => {
                      openDetail(null)
                      navigate('find', { q: SPECIALTY_BY_ID[id].aliases[0] })
                    }}
                  >
                    {SPECIALTY_BY_ID[id].emoji} {SPECIALTY_BY_ID[id].name.split(' – ')[0]} · {s.score}
                  </button>
                ))}
              </div>
              <p className="meta" style={{ marginTop: 8 }}>
                Điểm chuyên môn là xếp hạng biên tập để tham khảo, chưa phải xếp hạng chính thức của cơ quan nhà nước.
              </p>
            </div>
          )}

          {!place.inBhytList && (
            <div className="alert info">
              <b>Khám theo giấy chuyển tuyến.</b> Cơ sở này không nhận đăng ký KCB ban đầu. Nếu tự đi khám không có
              giấy chuyển tuyến, mức hưởng BHYT có thể bị giảm (xem mục “Chi phí BHYT”).
              {refs.length > 0 ? (
                <ul style={{ margin: '8px 0 0 18px' }}>
                  {refs.map((r) => (
                    <li key={r.place.id}>
                      {r.place.name} ({fmtKm(r.km)})
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ marginTop: 6 }}>Chọn vị trí của bạn để xem cơ sở ban đầu gần nhất có thể chuyển tuyến.</p>
              )}
              {refs.length > 0 && (
                <p style={{ marginTop: 6 }}>
                  Trên là các bệnh viện gần bạn đang nhận đăng ký mới. Việc chuyển tuyến do bác sĩ quyết định.
                </p>
              )}
            </div>
          )}

          {f?.conditions.length ? <div className="alert">{f.conditions.join('\n')}</div> : null}
          {f && (
            <>
              <div>
                <p>
                  <b>Đăng ký KCB ban đầu</b>
                </p>
                <div className="note">{f.registration.join('\n')}</div>
              </div>
              <div>
                <p>
                  <b>Giờ khám và ghi chú</b>
                </p>
                <div className="note">{formatHoursText(f.hours)}</div>
              </div>
              <p className="meta">Nhãn công lập / tư nhân được suy từ tên cơ sở, không có trong danh sách của BHXH.</p>
            </>
          )}

          {saved && (
            <div>
              <label htmlFor="place-note">Ghi chú cá nhân của bạn (lưu riêng tư)</label>
              <input
                id="place-note"
                className="inp"
                placeholder="Ví dụ: Gần nhà ông bà, khoa Nhi cổng số 2…"
                value={note}
                maxLength={300}
                onChange={(e) => setNote(place.id, e.target.value)}
              />
            </div>
          )}

          {reportOpen && (
            <form onSubmit={sendReport} className="card stack" style={{ background: 'var(--gray-s)' }}>
              <label htmlFor="report-msg">Báo sai địa chỉ, giờ khám hoặc thông tin BHYT</label>
              <input
                id="report-msg"
                className="inp"
                required
                maxLength={600}
                placeholder="Mô tả điểm chưa chính xác…"
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
              />
              <div className="row">
                <button className="btn s p" type="submit" disabled={sending}>
                  {sending ? 'Đang gửi…' : 'Gửi góp ý'}
                </button>
                <button className="btn s" type="button" onClick={() => setReportOpen(false)}>
                  Hủy
                </button>
              </div>
            </form>
          )}

          <div className="row">
            <a className="btn p" href={directionsUrl(place, origin)} target="_blank" rel="noopener noreferrer">
              <Navigation /> Chỉ đường
            </a>
            <button className="btn" onClick={copy}>
              <Copy /> Chép địa chỉ
            </button>
            <button className={`btn${saved ? ' on' : ''}`} aria-pressed={saved} onClick={() => toggleSaved(place.id)}>
              {saved ? <BookmarkCheck /> : <Bookmark />} {saved ? 'Đã lưu' : 'Lưu'}
            </button>
            <button
              className="btn"
              onClick={() => {
                openDetail(null)
                navigate('cost', { place: place.id })
              }}
            >
              <Calculator /> Ước tính chi phí
            </button>
            <button className="btn ghost s" onClick={() => setReportOpen((v) => !v)}>
              <Flag /> Báo sai
            </button>
            <button className="btn ghost" onClick={() => openDetail(null)}>
              Đóng
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
