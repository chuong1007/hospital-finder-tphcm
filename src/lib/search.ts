import MiniSearch from 'minisearch'
import { SPECIALTIES, SPECIALTY_BY_ID } from '../data/specialties'
import { norm, normCode } from './text'
import { km } from './geo'
import type { Level, Origin, Ownership, Place, SpecialtyDef, SpecialtyScore, Ward } from './types'

/* ───────────────────────── Phân tích câu truy vấn ───────────────────────── */

interface Tok {
  raw: string
  folded: string
  marks: boolean
}

const tokenize = (q: string): Tok[] =>
  q
    .toLowerCase()
    .normalize('NFC')
    .split(/[\s,.;()]+/)
    .filter(Boolean)
    .map((raw) => {
      const folded = norm(raw)
      return { raw, folded, marks: folded !== raw }
    })

/** Token người dùng gõ khớp token trong từ điển? Có dấu → phải khớp đúng dấu; không dấu → so khớp bỏ dấu. */
const tokMatch = (q: Tok, a: Tok, prefix = false): boolean => {
  if (q.raw === a.raw) return true
  if (q.marks) return prefix ? a.raw.startsWith(q.raw) : false
  return prefix ? a.folded.startsWith(q.folded) : q.folded === a.folded
}

interface AliasEntry {
  spec: SpecialtyDef
  toks: Tok[]
}
const ALIASES: AliasEntry[] = SPECIALTIES.flatMap((spec) =>
  spec.aliases.map((a) => ({ spec, toks: tokenize(a) })),
).sort((x, y) => y.toks.length - x.toks.length || y.toks.join('').length - x.toks.join('').length)

interface AliasHit {
  spec: SpecialtyDef
  start: number
  len: number
}

function findAliasHits(q: Tok[], prefixLast: boolean): AliasHit[] {
  const hits: AliasHit[] = []
  for (const { spec, toks } of ALIASES) {
    for (let i = 0; i + toks.length <= q.length; i++) {
      let ok = true
      for (let j = 0; j < toks.length; j++) {
        const isLast = i + j === q.length - 1
        if (!tokMatch(q[i + j], toks[j], prefixLast && isLast && q[i + j].folded.length >= 2)) {
          ok = false
          break
        }
      }
      if (ok) hits.push({ spec, start: i, len: toks.length })
    }
  }
  return hits
}

const LEVEL_PHRASES: { label: string; phrases: string[]; levels: Level[] }[] = [
  { label: 'Tuyến cuối (cấp chuyên sâu)', phrases: ['tuyen cuoi', 'chuyen sau', 'trung uong', 'tuyen tw'], levels: ['S'] },
  { label: 'Cấp cơ bản (tuyến huyện cũ)', phrases: ['co ban', 'tuyen huyen', 'tuyen co ban'], levels: ['B'] },
  { label: 'Cấp ban đầu', phrases: ['ban dau', 'tuyen ban dau', 'tuyen xa'], levels: ['D'] },
]

const FILTER_PHRASES: {
  label: string
  phrases: string[]
  apply: (f: Filters) => void
}[] = [
  { label: 'Công lập', phrases: ['cong lap'], apply: (f) => (f.ownership = 'P') },
  { label: 'Tư nhân', phrases: ['tu nhan'], apply: (f) => (f.ownership = 'T') },
  { label: 'Có ghi chú 24/24', phrases: ['24/24', '24h', '24 24'], apply: (f) => (f.er = true) },
  { label: 'Có khám Chủ nhật', phrases: ['chu nhat', 'cn'], apply: (f) => (f.sunday = true) },
]
const NEAR_PHRASES = ['gan toi', 'gan nhat', 'gan day', 'quanh day']
const STOP = new Set(['benh', 'vien', 'bv', 'co', 'so', 'kham', 'phong', 'cua', 'toi', 'tim', 'kiem', 'o'])

export interface Filters {
  levels?: Level[]
  ownership?: Ownership
  er?: boolean
  sunday?: boolean
  inBhytList?: boolean
}

export interface ParsedQuery {
  raw: string
  code?: string
  specialty?: SpecialtyDef
  altSpecialties: SpecialtyDef[]
  filters: Filters
  near: boolean
  /** Phần còn lại sau khi đã tách ý định, đã bỏ dấu, dùng tìm theo tên/địa chỉ. */
  text: string
  /** Các nhãn ý định để hiển thị thành chip. */
  chips: { key: string; label: string }[]
}

function includesPhrase(folded: string, phrase: string): boolean {
  return (' ' + folded + ' ').includes(' ' + phrase + ' ')
}

export function parseQuery(raw: string): ParsedQuery {
  const toks = tokenize(raw.slice(0, 120))
  const used = new Array<boolean>(toks.length).fill(false)
  const chips: ParsedQuery['chips'] = []
  const filters: Filters = {}
  let near = false
  let specialty: SpecialtyDef | undefined
  const alt: SpecialtyDef[] = []

  // 1) Mã cơ sở
  let code: string | undefined
  toks.forEach((t, i) => {
    const c = normCode(t.raw)
    if (c && !code) {
      code = c
      used[i] = true
      chips.push({ key: 'code', label: 'Mã ' + c })
    }
  })

  // 2) Chuyên khoa (cụm dài nhất thắng; cụm trùng token bị bỏ)
  const hits = findAliasHits(toks, false)
  for (const h of hits) {
    const free = Array.from({ length: h.len }, (_, k) => h.start + k).every((i) => !used[i])
    if (!free) continue
    if (!specialty) {
      specialty = h.spec
      chips.push({ key: 'spec', label: 'Chuyên khoa: ' + h.spec.name })
    } else if (h.spec.id !== specialty.id && !alt.some((a) => a.id === h.spec.id)) {
      alt.push(h.spec)
    } else continue
    for (let k = 0; k < h.len; k++) used[h.start + k] = true
  }

  // 3) Cấp / loại / sở hữu / cờ nhanh / "gần tôi" (dựa trên chuỗi đã bỏ dấu)
  const foldedFree = () => toks.filter((_, i) => !used[i]).map((t) => t.folded).join(' ')
  const consume = (phrase: string) => {
    const words = phrase.split(' ')
    for (let i = 0; i + words.length <= toks.length; i++) {
      if (words.every((w, k) => !used[i + k] && toks[i + k].folded === w)) {
        words.forEach((_, k) => (used[i + k] = true))
        return true
      }
    }
    return false
  }
  for (const lv of LEVEL_PHRASES) {
    if (lv.phrases.some((p) => includesPhrase(foldedFree(), p))) {
      lv.phrases.forEach((p) => consume(p))
      filters.levels = lv.levels
      chips.push({ key: 'level', label: lv.label })
    }
  }
  for (const fp of FILTER_PHRASES) {
    if (fp.phrases.some((p) => includesPhrase(foldedFree(), p))) {
      fp.phrases.forEach((p) => consume(p))
      fp.apply(filters)
      chips.push({ key: 'f:' + fp.label, label: fp.label })
    }
  }
  if (NEAR_PHRASES.some((p) => includesPhrase(foldedFree(), p))) {
    NEAR_PHRASES.forEach((p) => consume(p))
    near = true
    chips.push({ key: 'near', label: 'Gần tôi' })
  }

  const text = toks
    .filter((t, i) => !used[i] && !STOP.has(t.folded))
    .map((t) => t.folded)
    .join(' ')
    .trim()
  return { raw, code, specialty, altSpecialties: alt, filters, near, text, chips }
}

/* ───────────────────────── Chỉ mục tìm theo văn bản ───────────────────────── */

interface Doc {
  id: string
  name: string
  code: string
  codeCompact: string
  place: string
}

export type SortMode = 'expert' | 'near' | 'name'

export interface ResultItem {
  place: Place
  /** Điểm chuyên khoa của chuyên khoa đang tìm (nếu có). */
  spec?: SpecialtyScore
  distanceKm?: number
}

export interface SearchOutput {
  parsed: ParsedQuery
  items: ResultItem[]
  mode: 'specialty' | 'text' | 'filter' | 'empty'
  /** true nếu phải bỏ phần chữ để có kết quả (ví dụ "răng abcxyz"). */
  relaxed: boolean
}

export interface SuggestItem {
  kind: 'specialty' | 'place' | 'level' | 'filter' | 'ward' | 'code'
  label: string
  sub?: string
  /** Chuỗi truy vấn sẽ chạy khi chọn mục này. */
  query: string
  placeId?: string
  badge?: string
}
export interface SuggestGroup {
  title: string
  items: SuggestItem[]
}

const LEVEL_RANK: Record<string, number> = { S: 0, B: 1, D: 2, K: 3 }

export interface Engine {
  search: (q: string, opts?: { sort?: SortMode; origin?: Origin | null; extra?: Filters }) => SearchOutput
  suggest: (q: string, origin?: Origin | null) => SuggestGroup[]
  topFor: (specialtyId: string, limit?: number) => ResultItem[]
}

export function createEngine(
  places: Place[],
  wards: Ward[],
  pointOf: (p: Place) => [number, number] | undefined,
): Engine {
  const byId = new Map(places.map((p) => [p.id, p]))
  const wardLabel = (p: Place) => (p.wardId !== undefined ? wards[p.wardId]?.fullName ?? '' : '')

  const index = new MiniSearch<Doc>({
    fields: ['name', 'code', 'codeCompact', 'place'],
    storeFields: [],
    tokenize: (s) => s.split(/[\s,.;()]+/).filter(Boolean),
    processTerm: (t) => norm(t) || null,
    searchOptions: {
      boost: { name: 4, code: 6, codeCompact: 6, place: 1 },
      prefix: true,
      fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
      combineWith: 'AND',
    },
  })
  index.addAll(
    places.map<Doc>((p) => ({
      id: p.id,
      name: p.name,
      code: p.bhyt?.code ?? '',
      codeCompact: (p.bhyt?.code ?? '').replace('-', ''),
      place: [p.address ?? '', p.area ?? '', wardLabel(p)].join(' '),
    })),
  )

  const withDistance = (p: Place, origin?: Origin | null): number | undefined => {
    if (!origin) return undefined
    const pt = pointOf(p)
    return pt ? km(origin.point, pt) : undefined
  }

  const passes = (p: Place, f: Filters): boolean => {
    if (f.levels && !(p.level && f.levels.includes(p.level))) return false
    if (f.ownership && p.ownership !== f.ownership) return false
    if (f.er && !p.bhyt?.er) return false
    if (f.sunday && !p.bhyt?.sunday) return false
    if (f.inBhytList !== undefined && p.inBhytList !== f.inBhytList) return false
    return true
  }

  const textIds = (text: string): Map<string, number> => {
    const m = new Map<string, number>()
    if (!text) return m
    let res = index.search(text)
    if (!res.length) res = index.search(text, { combineWith: 'OR', fuzzy: (t) => (t.length >= 4 ? 0.25 : false) })
    for (const r of res) m.set(r.id, r.score)
    return m
  }

  const search: Engine['search'] = (q, opts = {}) => {
    const parsed = parseQuery(q)
    const { origin, sort = 'expert' } = opts
    const filters: Filters = { ...parsed.filters, ...opts.extra }
    const near = parsed.near || sort === 'near'
    let relaxed = false

    // Tìm theo mã: khớp chính xác lên đầu.
    if (parsed.code) {
      const hit = byId.get(parsed.code)
      if (hit) {
        return { parsed, mode: 'text', relaxed: false, items: [{ place: hit, distanceKm: withDistance(hit, origin) }] }
      }
    }

    if (parsed.specialty) {
      const sid = parsed.specialty.id
      let cands = places.filter((p) => p.specialties[sid] && passes(p, filters))
      if (parsed.text) {
        const ids = textIds(parsed.text)
        const narrowed = cands.filter((p) => ids.has(p.id))
        if (narrowed.length) cands = narrowed
        else relaxed = true
      }
      let items: ResultItem[] = cands.map((p) => ({
        place: p,
        spec: p.specialties[sid],
        distanceKm: withDistance(p, origin),
      }))
      items = sortItems(items, sort === 'near' || near ? 'near' : sort, !!origin)
      return { parsed, items, mode: 'specialty', relaxed }
    }

    if (parsed.text) {
      const ids = textIds(parsed.text)
      let items = places
        .filter((p) => ids.has(p.id) && passes(p, filters))
        .map<ResultItem>((p) => ({ place: p, distanceKm: withDistance(p, origin) }))
      // Giữ thứ tự theo độ liên quan, trừ khi người dùng chọn xếp khác.
      if (sort === 'near' || near) items = sortItems(items, 'near', !!origin)
      else if (sort === 'name') items = sortItems(items, 'name', !!origin)
      else items.sort((a, b) => (ids.get(b.place.id) ?? 0) - (ids.get(a.place.id) ?? 0))
      return { parsed, items, mode: 'text', relaxed }
    }

    const hasFilter = Object.values(filters).some((v) => v !== undefined)
    if (hasFilter) {
      const items = sortItems(
        places.filter((p) => p.inBhytList && passes(p, filters)).map<ResultItem>((p) => ({ place: p, distanceKm: withDistance(p, origin) })),
        near ? 'near' : sort === 'name' ? 'name' : 'level',
        !!origin,
      )
      return { parsed, items, mode: 'filter', relaxed }
    }
    return { parsed, items: [], mode: 'empty', relaxed }
  }

  function sortItems(items: ResultItem[], mode: SortMode | 'level', hasOrigin: boolean): ResultItem[] {
    const name = (a: ResultItem, b: ResultItem) => a.place.name.localeCompare(b.place.name, 'vi')
    const lvl = (a: ResultItem, b: ResultItem) =>
      (LEVEL_RANK[a.place.level ?? 'K'] ?? 3) - (LEVEL_RANK[b.place.level ?? 'K'] ?? 3)
    const dist = (a: ResultItem, b: ResultItem) =>
      (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
    return [...items].sort((a, b) => {
      if (mode === 'name') return name(a, b)
      if (mode === 'level') return lvl(a, b) || (hasOrigin ? dist(a, b) : 0) || name(a, b)
      if (mode === 'near' && hasOrigin) return dist(a, b) || (b.spec?.score ?? 0) - (a.spec?.score ?? 0) || name(a, b)
      // expert: điểm chuyên khoa giảm dần → cấp → gần → tên
      return (b.spec?.score ?? 0) - (a.spec?.score ?? 0) || lvl(a, b) || (hasOrigin ? dist(a, b) : 0) || name(a, b)
    })
  }

  const topFor: Engine['topFor'] = (sid, limit = 5) =>
    sortItems(
      places.filter((p) => p.specialties[sid]).map<ResultItem>((p) => ({ place: p, spec: p.specialties[sid] })),
      'expert',
      false,
    ).slice(0, limit)

  const suggest: Engine['suggest'] = (q, origin) => {
    const trimmed = q.trim().slice(0, 120)
    if (!trimmed) return []
    const toks = tokenize(trimmed)
    const groups: SuggestGroup[] = []

    // Chuyên khoa (khớp tiền tố ở token cuối)
    const specHits = findAliasHits(toks, true)
    const seen = new Set<string>()
    const specItems: SuggestItem[] = []
    for (const h of specHits) {
      if (seen.has(h.spec.id)) continue
      seen.add(h.spec.id)
      specItems.push({
        kind: 'specialty',
        label: h.spec.emoji + ' ' + h.spec.name,
        sub: 'Xếp theo chuyên môn cao nhất',
        query: h.spec.aliases[0],
      })
      if (specItems.length >= 3) break
    }
    if (specItems.length) groups.push({ title: 'Chuyên khoa', items: specItems })

    // Bệnh viện: ưu tiên đầu ngành của chuyên khoa vừa khớp, rồi khớp tên
    const placeItems: SuggestItem[] = []
    const addPlace = (p: Place, sub?: string) => {
      if (placeItems.length >= 5 || placeItems.some((x) => x.placeId === p.id)) return
      const best = Object.values(p.specialties).sort((a, b) => b.score - a.score)[0]
      placeItems.push({
        kind: 'place',
        label: p.name,
        sub: sub ?? (p.bhyt?.code ?? p.area ?? ''),
        query: p.name,
        placeId: p.id,
        badge: p.level === 'S' ? '★ Tuyến cuối' : best && best.score >= 92 ? '★ Đầu ngành' : undefined,
      })
    }
    const firstSpec = specHits[0]?.spec
    if (firstSpec) topFor(firstSpec.id, 3).forEach((r) => addPlace(r.place, firstSpec.name + ' · ' + r.spec?.badge))
    const text = parseQuery(trimmed).text || norm(trimmed)
    if (text.length >= 2) {
      const res = index.search(text, { prefix: true, fuzzy: (t) => (t.length >= 5 ? 0.2 : false), combineWith: 'AND' })
      for (const r of res.slice(0, 8)) addPlace(byId.get(r.id) as Place)
    }
    if (placeItems.length) groups.push({ title: 'Bệnh viện / cơ sở', items: placeItems })

    // Mã & tuyến
    const codeItems: SuggestItem[] = []
    const code = toks.map((t) => normCode(t.raw)).find(Boolean)
    if (code && byId.has(code)) {
      const p = byId.get(code) as Place
      codeItems.push({ kind: 'code', label: 'Mã ' + code, sub: p.name, query: code, placeId: code })
    }
    const f = norm(trimmed)
    for (const lv of LEVEL_PHRASES) {
      if (lv.phrases.some((p) => p.startsWith(f) || f.startsWith(p) || p.split(' ').some((w) => w.length > 2 && w.startsWith(f))))
        codeItems.push({ kind: 'level', label: '🏷 ' + lv.label, sub: 'Lọc theo cấp chuyên môn', query: lv.phrases[0] })
    }
    for (const fp of FILTER_PHRASES) {
      if (fp.phrases.some((p) => p.startsWith(f)) && f.length >= 2)
        codeItems.push({ kind: 'filter', label: '⚑ ' + fp.label, sub: 'Bộ lọc nhanh', query: fp.phrases[0] })
    }
    if (codeItems.length) groups.push({ title: 'Mã / Tuyến / Bộ lọc', items: codeItems })

    // Địa điểm (phường/xã)
    if (f.length >= 2) {
      const wardItems = wards
        .filter((w) => norm(w.name).startsWith(f) || norm(w.fullName).includes(' ' + f))
        .slice(0, 3)
        .map<SuggestItem>((w) => ({
          kind: 'ward',
          label: '📍 ' + w.fullName,
          sub: 'Các cơ sở trong khu vực',
          query: w.name,
        }))
      if (wardItems.length) groups.push({ title: 'Địa điểm', items: wardItems })
    }
    void origin
    return groups
  }

  return { search, suggest, topFor }
}

export { SPECIALTY_BY_ID }
