import { LocateFixed, Navigation, PhoneCall, Share2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PLACES, placePoint, wardName } from '../data/places'
import { km } from '../lib/geo'
import { addressLine, directionsUrl, fmtKm } from '../lib/labels'
import { originFromPoint } from '../lib/location'
import { useApp } from '../store'

/** Chế độ Khẩn cấp: Gọi 115 một chạm + 5 cơ sở cấp cứu 24/24 gần nhất + Chia sẻ vị trí. */
export function EmergencyDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.emergencyOpen)
  const setOpen = useApp((s) => s.setEmergencyOpen)
  const origin = useApp((s) => s.origin)
  const setOrigin = useApp((s) => s.setOrigin)
  const showToast = useApp((s) => s.showToast)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const erList = useMemo(() => {
    const cands = PLACES.filter((p) => p.bhyt?.er && (p.type === 'bv' || p.type === 'ttyt'))
    if (!origin) {
      return cands
        .sort((a, b) => (b.level === 'S' ? 1 : 0) - (a.level === 'S' ? 1 : 0))
        .slice(0, 5)
        .map((place) => ({ place, dist: undefined as number | undefined }))
    }
    return cands
      .map((place) => {
        const pt = placePoint(place)
        return { place, dist: pt ? km(origin.point, pt) : Infinity }
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5)
  }, [origin])

  const getGps = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt này không hỗ trợ định vị GPS.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const o = await originFromPoint([pos.coords.latitude, pos.coords.longitude], 'Vị trí hiện tại (GPS)', false)
        setOrigin(o)
        setLocating(false)
      },
      () => {
        setLocating(false)
        showToast('Không lấy được GPS. Hãy kiểm tra quyền truy cập vị trí.')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const shareLocation = async () => {
    if (!origin) {
      showToast('Hãy bấm “Lấy GPS ngay” trước khi chia sẻ vị trí.')
      return
    }
    const gmap = `https://maps.google.com/?q=${origin.point[0]},${origin.point[1]}`
    const text = `Khẩn cấp: vị trí hiện tại của tôi (${origin.label}): ${gmap}`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Vị trí khẩn cấp', text, url: gmap })
        return
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      showToast('Đã chép liên kết vị trí vào bộ nhớ tạm để gửi Zalo/SMS.')
    } catch {
      showToast(gmap)
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="er-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}
    >
      <div className="sheet-grip" aria-hidden />
      <div className="stack">
        <div className="alert" style={{ borderColor: '#FDA29B', background: '#FEF3F2', color: '#B42318' }}>
          <h2 id="er-title" style={{ color: '#B42318', marginBottom: 4 }}>
            🚑 Hỗ trợ Cấp cứu Khẩn cấp
          </h2>
          <p>
            Nếu người bệnh khó thở, đau ngực dữ dội, đột quỵ, chấn thương nặng hoặc bất tỉnh,{' '}
            <b>hãy gọi 115 ngay lập tức</b>. Các trường hợp cấp cứu được hưởng BHYT tại bất kỳ bệnh viện nào.
          </p>
        </div>

        <div className="row">
          <a
            href="tel:115"
            className="btn p"
            style={{ flex: 2, minHeight: 52, fontSize: 17, background: '#D92D20', borderColor: '#D92D20' }}
          >
            <PhoneCall /> GỌI CẤP CỨU 115
          </a>
          <button className="btn" style={{ flex: 1, minHeight: 52 }} onClick={getGps} disabled={locating}>
            <LocateFixed /> {locating ? 'Đang định vị…' : 'Lấy GPS ngay'}
          </button>
        </div>

        {origin && (
          <div className="row between">
            <span className="meta">📍 Đang xếp từ: {origin.label}</span>
            <button className="btn s" onClick={shareLocation}>
              <Share2 /> Gửi vị trí qua Zalo/SMS
            </button>
          </div>
        )}

        <div>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>
            {origin ? 'Bệnh viện trực cấp cứu 24/24 gần bạn nhất' : 'Bệnh viện trực cấp cứu 24/24 tuyến cuối'}
          </p>
          <div className="stack">
            {erList.map(({ place, dist }) => (
              <div key={place.id} className="card" style={{ padding: 14 }}>
                <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <div>
                    <b style={{ fontSize: 15 }}>{place.name}</b>
                    <div className="meta">{wardName(place.wardId)} · {addressLine(place)}</div>
                  </div>
                  {dist !== undefined && Number.isFinite(dist) && (
                    <span className="dist" style={{ fontSize: 16 }}>
                      {fmtKm(dist)}
                    </span>
                  )}
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <a
                    className="btn s p"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={directionsUrl(place, origin)}
                  >
                    <Navigation /> Mở bản đồ chỉ đường
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
