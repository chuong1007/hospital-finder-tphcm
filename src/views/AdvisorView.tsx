import { LocateFixed, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PlaceCard } from '../components/PlaceCard'
import { PLACES, placePoint, WARDS } from '../data/places'
import { ageOK } from '../lib/bhyt'
import { km } from '../lib/geo'
import { originFromPoint } from '../lib/location'
import { useApp } from '../store'

type Priority = 'near' | 'big' | 'public' | 'weekend'

export function AdvisorView() {
  const origin = useApp((s) => s.origin)
  const setOrigin = useApp((s) => s.setOrigin)
  const showToast = useApp((s) => s.showToast)

  const [wardId, setWardId] = useState<string>(origin && origin.wardId >= 0 ? String(origin.wardId) : '')
  const [ageGroup, setAgeGroup] = useState<'child' | 'student' | 'adult' | 'senior'>('adult')
  const [cardMode, setCardMode] = useState<'new' | 'renew'>('new')
  const [priority, setPriority] = useState<Priority>('near')
  const [locating, setLocating] = useState(false)

  const ageValue = ageGroup === 'child' ? 3 : ageGroup === 'student' ? 10 : ageGroup === 'senior' ? 65 : 30

  const effectivePoint = useMemo<[number, number] | null>(() => {
    if (wardId !== '') return WARDS[Number(wardId)]?.center ?? null
    if (origin) return origin.point
    return null
  }, [wardId, origin])

  const useGps = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ GPS.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const o = await originFromPoint([pos.coords.latitude, pos.coords.longitude], 'Vị trí GPS', false)
        setOrigin(o)
        if (o.wardId >= 0) setWardId(String(o.wardId))
        setLocating(false)
      },
      () => {
        setLocating(false)
        showToast('Chưa lấy được GPS, bạn có thể chọn Phường/xã ở danh sách.')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const recommendations = useMemo(() => {
    const cands = PLACES.filter((p) => {
      if (!p.bhyt) return false
      if (cardMode === 'new' && p.status !== 'new') return false
      if (cardMode === 'renew' && p.status === 'special') return false
      if (!ageOK(p.bhyt, ageValue)) return false
      return true
    })

    return cands
      .map((p) => {
        const pt = placePoint(p)
        const dist = effectivePoint && pt ? km(effectivePoint, pt) : undefined
        let score = 50
        const reasons: string[] = []

        if (dist !== undefined) {
          const distBonus = Math.max(0, 35 - dist * 4)
          score += priority === 'near' ? distBonus * 1.4 : distBonus * 0.8
          if (dist < 3) reasons.push(`Rất gần bạn (~${dist.toFixed(1).replace('.', ',')} km)`)
        }
        if (p.type === 'bv') {
          score += priority === 'big' ? 22 : 10
          reasons.push('Là bệnh viện (đầy đủ khoa phòng hơn trạm/phòng khám)')
        }
        if (p.level === 'S') {
          score += priority === 'big' ? 24 : 12
          reasons.push('Cấp chuyên sâu (tuyến cuối)')
        } else if (p.level === 'B') {
          score += priority === 'big' ? 14 : 8
          reasons.push('Cấp cơ bản')
        }
        if (p.ownership === 'P') {
          score += priority === 'public' ? 20 : 6
          reasons.push('Cơ sở công lập (áp giá khám BHYT nhà nước, ít chênh lệch)')
        }
        if (p.bhyt?.er || p.bhyt?.sunday) {
          score += priority === 'weekend' ? 24 : 6
          reasons.push(
            p.bhyt.er && p.bhyt.sunday
              ? 'Có trực 24/24 và khám Chủ nhật'
              : p.bhyt.er
                ? 'Có trực 24/24'
                : 'Có khám Chủ nhật',
          )
        }
        if (ageGroup === 'senior' && p.specialties['lao-khoa']) {
          score += 15
          reasons.push('Có thế mạnh chăm sóc người cao tuổi')
        }
        if (ageGroup === 'child' && p.specialties.nhi) {
          score += 18
          reasons.push('Có chuyên khoa Nhi')
        }
        if (p.bhyt?.conditions.length) {
          score -= 15
          reasons.push('Lưu ý: có điều kiện đối tượng kèm theo')
        }

        const finalScore = Math.min(99, Math.max(40, Math.round(score)))
        return {
          place: p,
          distanceKm: dist,
          spec: {
            score: finalScore,
            badge: 'Phù hợp',
            why: 'Lý do gợi ý: ' + reasons.slice(0, 3).join(' · ') + '.',
          },
        }
      })
      .sort((a, b) => (b.spec?.score ?? 0) - (a.spec?.score ?? 0) || (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
      .slice(0, 6)
  }, [ageGroup, ageValue, cardMode, priority, effectivePoint])

  return (
    <section className="stack" style={{ gap: 16 }}>
      <div>
        <h1>
          <Sparkles size={24} style={{ verticalAlign: 'text-bottom' }} /> Trợ lý chọn nơi đăng ký KCB BHYT
        </h1>
        <p className="sub" style={{ marginBottom: 0 }}>
          Điền 4 thông tin dưới đây để hệ thống chấm điểm minh bạch các cơ sở nhận đăng ký BHYT phù hợp nhất với bạn.
        </p>
      </div>

      <div className="card stack">
        <div className="grid2">
          <div>
            <label htmlFor="adv-ward">1. Khu vực sinh sống của bạn</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <select id="adv-ward" style={{ flex: 1, minWidth: 0 }} value={wardId} onChange={(e) => setWardId(e.target.value)}>
                <option value="">{origin ? `Theo vị trí đã đặt (${origin.label})` : '-- Chọn phường / xã --'}</option>
                {[...WARDS]
                  .sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }))
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.fullName}
                    </option>
                  ))}
              </select>
              <button type="button" className="btn" style={{ flex: 'none', minHeight: 44 }} onClick={useGps} disabled={locating}>
                <LocateFixed /> GPS
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="adv-age">2. Độ tuổi người tham gia BHYT</label>
            <select
              id="adv-age"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as typeof ageGroup)}
            >
              <option value="adult">Người lớn (16 – 59 tuổi)</option>
              <option value="senior">Người cao tuổi (từ 60 tuổi)</option>
              <option value="student">Học sinh (6 – 15 tuổi)</option>
              <option value="child">Trẻ em dưới 6 tuổi</option>
            </select>
          </div>

          <div>
            <label htmlFor="adv-card">3. Nhu cầu thẻ BHYT</label>
            <select id="adv-card" value={cardMode} onChange={(e) => setCardMode(e.target.value as 'new' | 'renew')}>
              <option value="new">Đăng ký mới hoặc đổi nơi KCB đầu quý</option>
              <option value="renew">Gia hạn tiếp thẻ BHYT đang có</option>
            </select>
          </div>

          <div>
            <label htmlFor="adv-prio">4. Điều bạn ưu tiên nhất</label>
            <select id="adv-prio" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="near">Gần nhà nhất, đi lại thuận tiện</option>
              <option value="big">Bệnh viện lớn (cấp cơ bản / tuyến cuối)</option>
              <option value="public">Bệnh viện công lập (ít phí chênh lệch)</option>
              <option value="weekend">Có khám Chủ nhật hoặc trực 24/24</option>
            </select>
          </div>
        </div>
      </div>

      <div className="row between">
        <h2 style={{ margin: 0 }}>Top {recommendations.length} nơi đăng ký phù hợp nhất</h2>
        {!effectivePoint && <span className="meta">Chọn phường hoặc bấm GPS để tính điểm khoảng cách chính xác</span>}
      </div>

      <div className="list">
        {recommendations.map((it, i) => (
          <PlaceCard key={it.place.id} item={it} rank={i + 1} />
        ))}
      </div>
    </section>
  )
}
