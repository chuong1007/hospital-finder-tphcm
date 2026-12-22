import { Bookmark, BookmarkCheck, GitCompare, Navigation } from 'lucide-react'
import { wardName } from '../data/places'
import { addressLine, directionsUrl, fmtKm } from '../lib/labels'
import { estimateMotorbikeMinutes } from '../lib/location'
import type { ResultItem } from '../lib/search'
import { useApp } from '../store'
import { Highlight } from './Highlight'
import { LeaderBadge, LevelBadge, OwnershipBadge, PlaceBadges } from './PlaceBadges'

interface Props {
  item: ResultItem
  rank?: number
  query?: string
}

export function PlaceCard({ item, rank, query = '' }: Props) {
  const { place: p, spec, distanceKm } = item
  const saved = useApp((s) => s.saved.includes(p.id))
  const toggleSaved = useApp((s) => s.toggleSaved)
  const comparing = useApp((s) => s.compare.includes(p.id))
  const toggleCompare = useApp((s) => s.toggleCompare)
  const openDetail = useApp((s) => s.openDetail)
  const origin = useApp((s) => s.origin)

  const eta = distanceKm !== undefined ? estimateMotorbikeMinutes(distanceKm) : null
  const isLeader = spec?.badge === 'Đầu ngành'

  return (
    <article className={`card hos${p.level === 'S' ? ' is-top' : ''}`}>
      <div className="top">
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 12, minWidth: 0 }}>
          {rank !== undefined && <span className={`rank${rank <= 3 ? ' r' + rank : ''}`}>{rank}</span>}
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6, alignItems: 'center' }}>
              <h3
                role="button"
                tabIndex={0}
                onClick={() => openDetail(p.id)}
                onKeyDown={(e) => e.key === 'Enter' && openDetail(p.id)}
              >
                <Highlight text={p.name} query={query} />
              </h3>
              <OwnershipBadge ownership={p.ownership} />
              {p.level && <LevelBadge level={p.level} />}
              {isLeader && <LeaderBadge label={spec.badge} />}
            </div>
            <div className="meta" style={{ marginTop: 2 }}>
              {p.bhyt ? `Mã ${p.bhyt.code} · ${wardName(p.wardId)}` : p.area}
              {spec && <span className="score"> · Điểm chuyên môn {spec.score}</span>}
            </div>
          </div>
        </div>
        {distanceKm !== undefined && eta && (
          <div className="dist">
            {fmtKm(distanceKm)}
            <small>
              ~{eta.minutes} phút xe máy · {p.coords && !origin?.approx ? 'tọa độ thực' : 'ước tính'}
            </small>
          </div>
        )}
      </div>
      <PlaceBadges place={p} spec={spec} hideLeader={isLeader} hideLevel={Boolean(p.level)} />
      {spec && <div className="why">{spec.why}</div>}
      <div className="meta" style={{ color: 'var(--text)' }}>
        {addressLine(p)}
      </div>
      <div className="row">
        <button className="btn s" onClick={() => openDetail(p.id)}>
          Chi tiết
        </button>
        <a className="btn s" target="_blank" rel="noopener noreferrer" href={directionsUrl(p, origin)}>
          <Navigation /> Chỉ đường
        </a>
        <button
          className={`btn s${saved ? ' on' : ''}`}
          aria-pressed={saved}
          onClick={() => toggleSaved(p.id)}
        >
          {saved ? <BookmarkCheck /> : <Bookmark />} {saved ? 'Đã lưu' : 'Lưu'}
        </button>
        <button
          className={`btn s${comparing ? ' on' : ''}`}
          aria-pressed={comparing}
          onClick={() => toggleCompare(p.id)}
        >
          <GitCompare /> {comparing ? 'Đang so sánh' : 'So sánh'}
        </button>
      </div>
    </article>
  )
}
