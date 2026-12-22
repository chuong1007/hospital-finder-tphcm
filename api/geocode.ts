import { z } from 'zod'

const QuerySchema = z.object({
  q: z.string().trim().min(2).max(140),
})

// Giới hạn tần suất đơn giản theo IP trên mỗi instance để chống lạm dụng
const hits = new Map<string, { n: number; reset: number }>()
function allowIp(ip: string): boolean {
  const now = Date.now()
  const cur = hits.get(ip)
  if (!cur || now > cur.reset) {
    hits.set(ip, { n: 1, reset: now + 60_000 })
    return true
  }
  if (cur.n >= 30) return false
  cur.n++
  return true
}

export default async function handler(
  req: { method?: string; query?: Record<string, unknown>; headers?: Record<string, string | string[] | undefined> },
  res: {
    status: (code: number) => { json: (body: unknown) => void }
    setHeader: (k: string, v: string) => void
  },
) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const ip = String(req.headers?.['x-forwarded-for'] ?? 'local').split(',')[0].trim()
  if (!allowIp(ip)) {
    res.status(429).json({ error: 'Too many requests' })
    return
  }

  const parsed = QuerySchema.safeParse(req.query ?? {})
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid query' })
    return
  }

  const q = parsed.data.q
  // Chỉ gọi host cố định (chống SSRF), giới hạn vùng TP.HCM mở rộng
  const upstream =
    'https://photon.komoot.io/api/?limit=1&bbox=106.2,10.2,107.5,11.5&q=' +
    encodeURIComponent(q + ', Hồ Chí Minh')

  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 5000)
    const r = await fetch(upstream, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'HospitalFinderTPHCM/2.0 (personal-public-project)' },
    })
    clearTimeout(timer)
    if (!r.ok) {
      res.status(502).json({ error: 'Upstream unavailable' })
      return
    }
    const j = (await r.json()) as { features?: { geometry?: { coordinates?: [number, number] } }[] }
    const coords = j.features?.[0]?.geometry?.coordinates
    // Cache trên CDN Vercel cho cùng chuỗi địa chỉ để giảm tải upstream
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800')
    if (!coords) {
      res.status(404).json({ error: 'Not found' })
      return
    }
    res.status(200).json({ lat: coords[1], lon: coords[0] })
  } catch {
    res.status(504).json({ error: 'Geocode timeout' })
  }
}
