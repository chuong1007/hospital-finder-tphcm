import { getOpenStatus } from '../lib/hours'
import { LEVEL_LABEL, OWNERSHIP_LABEL, STATUS_LABEL } from '../lib/labels'
import type { Place, SpecialtyScore } from '../lib/types'

export function PlaceBadges({ place, spec }: { place: Place; spec?: SpecialtyScore }) {
  const open = getOpenStatus(place)
  const openClass =
    open.state === 'open24'
      ? 'er-solid'
      : open.state === 'open'
        ? 'new'
        : open.state === 'closing'
          ? 'warn'
          : ''

  return (
    <div className="badges">
      {spec && spec.score >= 72 && (
        <span className={`badge ${spec.score >= 84 ? 'tc' : 'expert'}`}>★ {spec.badge}</span>
      )}
      <span className={`badge own-${place.ownership}`}>{OWNERSHIP_LABEL[place.ownership]}</span>
      {place.level === 'S' && <span className="badge tc">★ Tuyến cuối</span>}
      {place.status ? (
        <span className={`badge ${place.status}`}>{STATUS_LABEL[place.status]}</span>
      ) : (
        <span className="badge warn">Khám theo giấy chuyển tuyến</span>
      )}
      {place.level && (
        <span className={`badge ${place.level === 'S' ? 'lv-solid' : 'lv'}`}>
          Cấp {LEVEL_LABEL[place.level].toLowerCase()}
        </span>
      )}
      <span className={`badge ${openClass}`}>● {open.label}</span>
      {!!place.bhyt?.minAge && <span className="badge">Không nhận dưới {place.bhyt.minAge} tuổi</span>}
      {!!place.bhyt?.conditions.length && <span className="badge renew">Có điều kiện</span>}
    </div>
  )
}
