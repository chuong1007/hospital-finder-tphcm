import { CalendarPlus, PhoneCall, Search, Sparkles } from 'lucide-react'
import { FACILITIES, PLACES, placePoint, WARDS } from '../data/places'
import { POPULAR_SPECIALTIES, SPECIALTY_BY_ID } from '../data/specialties'
import { nextRegWindow } from '../lib/bhyt'
import { km } from '../lib/geo'
import { fmtKm, LEVEL_LABEL, STATUS_LABEL } from '../lib/labels'
import type { Level } from '../lib/types'
import { useNavigate } from '../router'
import { useApp } from '../store'

function downloadIcsReminder() {
  const w = nextRegWindow()
  const target = w.open ? w.to : w.from
  const y = target.getFullYear()
  const m = String(target.getMonth() + 1).padStart(2, '0')
  const d = String(target.getDate()).padStart(2, '0')
  const dt = `${y}${m}${d}`
  const summary = w.open
    ? `Hạn cuối đổi nơi đăng ký KCB BHYT Quý ${w.quarter}`
    : `Mở đợt đổi nơi đăng ký KCB BHYT Quý ${w.quarter}`
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Timbenhvien TPHCM//VI',
    'BEGIN:VEVENT',
    `UID:bhyt-q${w.quarter}-${y}@timbenhvien`,
    `DTSTART;VALUE=DATE:${dt}`,
    `SUMMARY:${summary}`,
    'DESCRIPTION:Đổi nơi đăng ký khám chữa bệnh BHYT ban đầu trên ứng dụng VssID hoặc Cổng DVC BHXH (từ ngày 01 đến 15 đầu quý).',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `nhac-doi-noi-kcb-q${w.quarter}-${y}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function HomeView() {
  const navigate = useNavigate()
  const openDetail = useApp((s) => s.openDetail)
  const setEmergencyOpen = useApp((s) => s.setEmergencyOpen)
  const origin = useApp((s) => s.origin)

  const win = nextRegWindow()
  const fmtDate = (d: Date) => d.toLocaleDateString('vi-VN')

  const totalBhyt = FACILITIES.length
  const countNew = FACILITIES.filter((f) => f.status === 'new').length
  const countRenew = FACILITIES.filter((f) => f.status === 'renew').length
  const countSpecialtyDir = PLACES.filter((p) => !p.inBhytList || p.level === 'S').length

  const topHospitals = PLACES.filter((p) => p.level === 'S')
    .map((p) => {
      const pt = origin ? placePoint(p) : undefined
      return { place: p, dist: origin && pt ? km(origin.point, pt) : undefined }
    })
    .sort(
      (a, b) =>
        Number(a.place.status !== 'new') - Number(b.place.status !== 'new') ||
        (a.dist ?? 0) - (b.dist ?? 0),
    )

  const wardCounts = new Map<number, number>()
  for (const f of FACILITIES) wardCounts.set(f.wardId, (wardCounts.get(f.wardId) ?? 0) + 1)
  const topWards = [...wardCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const maxLevelCount = FACILITIES.filter((f) => f.level === 'D').length

  return (
    <section className="stack" style={{ gap: 16 }}>
      <div>
        <h1>Tìm bệnh viện thông minh TP.HCM</h1>
        <p className="sub" style={{ marginBottom: 4 }}>
          Tra cứu 419 cơ sở BHYT ban đầu (Quý IV/2026) & xếp hạng chuyên khoa các bệnh viện đầu ngành
        </p>
      </div>

      {/* Lưới tìm nhanh theo chuyên khoa */}
      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Tìm nhanh theo chuyên khoa</h2>
          <span className="meta">Xếp từ đầu ngành trở xuống</span>
        </div>
        <div className="spec-grid">
          {POPULAR_SPECIALTIES.map((id) => {
            const s = SPECIALTY_BY_ID[id]
            return (
              <button
                key={id}
                type="button"
                className="spec-btn"
                onClick={() => navigate('find', { q: s.aliases[0] })}
              >
                <span className="e" aria-hidden>
                  {s.emoji}
                </span>
                <span>{s.name.split(' – ')[0]}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Lối tắt Trợ lý BHYT (nền xanh chữ trắng) & Đợt đổi KCB (blur pastel viền blue mỏng) */}
      <div className="grid2">
        <div className="card hero-blue">
          <h2 style={{ marginBottom: 6 }}>
            <Sparkles size={18} style={{ verticalAlign: 'text-bottom' }} /> Trợ lý chọn nơi đăng ký BHYT
          </h2>
          <p style={{ fontSize: 13.5, lineHeight: 1.55 }}>
            Trả lời 4 câu ngắn về vị trí, độ tuổi và ưu tiên để nhận 5 cơ sở đăng ký KCB phù hợp nhất kèm lý do rõ ràng.
          </p>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn hero-white" onClick={() => navigate('advisor')}>
              Bắt đầu tư vấn 4 bước
            </button>
            <button className="btn hero-glass" onClick={() => navigate('find')}>
              <Search /> Tra cứu danh sách
            </button>
          </div>
        </div>

        <div className="card pastel-blur">
          <div className="row between">
            <h2 style={{ marginBottom: 6 }}>
              {win.open ? '🟢 Đang mở đợt đổi nơi KCB' : '🗓 Đợt đổi nơi KCB tiếp theo'}
            </h2>
            <span className="badge lv-solid">Quý {win.quarter}</span>
          </div>
          <p className="meta" style={{ color: 'var(--text)', lineHeight: 1.55 }}>
            {win.open
              ? `Còn ${win.days} ngày (hạn hết ${fmtDate(win.to)}).`
              : `Còn ${win.days} ngày nữa mở đợt: từ ${fmtDate(win.from)} đến hết ${fmtDate(win.to)}.`}{' '}
            Theo quy định BHYT, người tham gia được đổi nơi KCB trong 15 ngày đầu mỗi quý.
          </p>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn s" onClick={downloadIcsReminder}>
              <CalendarPlus /> Thêm lịch nhắc (.ics)
            </button>
            <button
              className="btn s"
              style={{ borderColor: '#FDA4AF', color: '#E11D48', background: 'var(--card)' }}
              onClick={() => setEmergencyOpen(true)}
            >
              <PhoneCall /> Cấp cứu 115 / 24h
            </button>
          </div>
        </div>
      </div>

      {/* 4 ô thống kê: mỗi số 1 màu, hover đổi sang màu pastel tương ứng */}
      <div className="grid4">
        <button className="card link stat stat-blue" onClick={() => navigate('find', { bhyt: '1' })}>
          <span>Cơ sở KCB ban đầu</span>
          <b>{totalBhyt}</b>
        </button>
        <button className="card link stat stat-green" onClick={() => navigate('find', { status: 'new' })}>
          <span>Nhận đăng ký mới</span>
          <b>{countNew}</b>
        </button>
        <button className="card link stat stat-amber" onClick={() => navigate('find', { status: 'renew' })}>
          <span>Chỉ gia hạn thẻ cũ</span>
          <b>{countRenew}</b>
        </button>
        <button className="card link stat stat-red" onClick={() => navigate('find', { q: 'tuyến cuối' })}>
          <span>Tuyến cuối & chuyên khoa</span>
          <b>{countSpecialtyDir}</b>
        </button>
      </div>

      {/* Tuyến cuối cấp chuyên sâu (card tone blue đồng bộ) */}
      <div className="card is-top">
        <div className="row between">
          <h2 style={{ margin: 0 }}>★ Bệnh viện tuyến cuối nhận BHYT ban đầu (cấp chuyên sâu)</h2>
          <button className="btn s" onClick={() => navigate('find', { q: 'tuyến cuối' })}>
            Xem tất cả
          </button>
        </div>
        <div className="toplist">
          {topHospitals.map(({ place: p, dist }) => (
            <button key={p.id} type="button" onClick={() => openDetail(p.id)}>
              <b>{p.name}</b>
              <div className="row">
                <span className="badge tc">★ Tuyến cuối</span>
                {p.status && <span className={`badge ${p.status}`}>{STATUS_LABEL[p.status]}</span>}
                {dist !== undefined && <span className="meta">{fmtKm(dist)}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Biểu đồ phân bổ */}
      <div className="grid2">
        <div className="card">
          <h2>Phân theo cấp chuyên môn</h2>
          {(['D', 'B', 'S', 'K'] as Level[]).map((lv) => {
            const n = FACILITIES.filter((f) => f.level === lv).length
            return (
              <button
                key={lv}
                type="button"
                className="bar"
                onClick={() => navigate('find', { level: lv })}
              >
                <span>{LEVEL_LABEL[lv]}</span>
                <div>
                  <i style={{ width: `${(n / maxLevelCount) * 100}%` }} />
                </div>
                <b>{n}</b>
              </button>
            )
          })}
        </div>
        <div className="card">
          <h2>Phường có nhiều cơ sở nhất</h2>
          {topWards.map(([wid, n]) => (
            <button
              key={wid}
              type="button"
              className="bar"
              onClick={() => navigate('find', { ward: String(wid) })}
            >
              <span>{WARDS[wid]?.name}</span>
              <div>
                <i style={{ width: `${(n / topWards[0][1]) * 100}%` }} />
              </div>
              <b>{n}</b>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
