import { getHoursSummary, getOpenStatus } from '../lib/hours'
import { LEVEL_LABEL, OWNERSHIP_LABEL, STATUS_LABEL } from '../lib/labels'
import type { Level, Ownership, Place, SpecialtyScore } from '../lib/types'

export function OwnershipBadge({ ownership }: { ownership: Ownership }) {
  return <span className={`badge own-${ownership}`}>{OWNERSHIP_LABEL[ownership]}</span>
}

export function LevelBadge({ level }: { level: Level }) {
  return (
    <span className={`badge ${level === 'S' ? 'lv-solid' : 'lv'}`}>
      Cấp {LEVEL_LABEL[level].toLowerCase()}
    </span>
  )
}

export function LeaderBadge({ label = 'Đầu ngành' }: { label?: string }) {
  return <span className="badge gold">★ {label}</span>
}

export function PlaceBadges({
  place,
  spec,
  hideLeader = false,
  hideLevel = false,
}: {
  place: Place
  spec?: SpecialtyScore
  /** true khi tag ★ Đầu ngành đã được đặt cạnh tên bệnh viện / tag Công lập - Tư nhân. */
  hideLeader?: boolean
  /** true khi tag Cấp ... đã được đặt cạnh tên bệnh viện. */
  hideLevel?: boolean
}) {
  const open = getOpenStatus(place)
  const hoursSummary = getHoursSummary(place)
  const openClass =
    open.state === 'open24'
      ? 'er-solid'
      : open.state === 'open'
        ? 'new'
        : open.state === 'closing'
          ? 'warn'
          : 'muted'

  const isLeader = spec?.badge === 'Đầu ngành'
  const isFit = spec?.badge === 'Phù hợp'
  const showSpecBadge = Boolean(spec && spec.score >= 72 && !(hideLeader && isLeader))
  // Tránh hiện trùng 2 tag "★ Tuyến cuối" khi vừa có điểm chuyên khoa vừa thuộc cấp S
  const showTopLevelBadge = place.level === 'S' && !(showSpecBadge && spec?.badge === 'Tuyến cuối')

  return (
    <div className="badges">
      {showSpecBadge && spec && (
        <span className={`badge ${isLeader ? 'gold' : isFit ? 'fit' : spec.score >= 84 ? 'tc' : 'expert'}`}>
          {isFit ? (
            <span className="fit-check" aria-hidden>
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <path
                  d="M2.5 6.2 4.8 8.5 9.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          ) : (
            '★'
          )}{' '}
          {spec.badge}
        </span>
      )}
      {showTopLevelBadge && <span className="badge tc">★ Tuyến cuối</span>}
      {place.status ? (
        <span className={`badge ${place.status}`}>{STATUS_LABEL[place.status]}</span>
      ) : (
        <span className="badge warn">Khám theo giấy chuyển tuyến</span>
      )}
      {!hideLevel && place.level && <LevelBadge level={place.level} />}
      <span
        className={`badge ${openClass} has-tip`}
        tabIndex={0}
        aria-label={`${open.label}. Khung giờ làm việc: ${hoursSummary.replace(/\n/g, '; ')}`}
      >
        ● {open.label}
        <span className="badge-tip" role="tooltip">
          <strong>Khung giờ làm việc</strong>
          <span>{hoursSummary}</span>
        </span>
      </span>
      {!!place.bhyt?.minAge && <span className="badge muted">Không nhận dưới {place.bhyt.minAge} tuổi</span>}
      {!!place.bhyt?.conditions.length && <span className="badge renew">Có điều kiện</span>}
    </div>
  )
}
