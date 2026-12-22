import { z } from 'zod'

// Giới hạn tọa độ trong vùng Nam Bộ để tránh lạm dụng khóa OpenRouteService ngoài mục đích
const CoordLat = z.coerce.number().min(9.5).max(12.0)
const CoordLon = z.coerce.number().min(105.5).max(108.0)

const RouteSchema = z.object({
  fromLat: CoordLat,
  fromLon: CoordLon,
  toLat: CoordLat,
  toLon: CoordLon,
})

export default async function handler(
  req: { method?: string; query?: Record<string, unknown> },
  res: {
    status: (code: number) => { json: (body: unknown) => void }
    setHeader: (k: string, v: string) => void
  },
) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  const parsed = RouteSchema.safeParse(req.query ?? {})
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coordinates' })
    return
  }

  const orsKey = process.env.ORS_API_KEY
  if (!orsKey) {
    res.status(503).json({ error: 'Routing key not configured' })
    return
  }

  // Làm tròn ~100m để tăng tỷ lệ trúng cache và bảo vệ vị trí chính xác của người dùng
  const fLat = Number(parsed.data.fromLat.toFixed(3))
  const fLon = Number(parsed.data.fromLon.toFixed(3))
  const tLat = Number(parsed.data.toLat.toFixed(4))
  const tLon = Number(parsed.data.toLon.toFixed(4))

  const url = `https://api.openrouteservice.org/v2/directions/driving-car?start=${fLon},${fLat}&end=${tLon},${tLat}`

  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 5000)
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { Authorization: orsKey, Accept: 'application/geo+json' },
    })
    clearTimeout(timer)
    if (!r.ok) {
      res.status(502).json({ error: 'Routing unavailable' })
      return
    }
    const j = (await r.json()) as {
      features?: { properties?: { summary?: { distance?: number; duration?: number } } }[]
    }
    const sum = j.features?.[0]?.properties?.summary
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).json({
      distanceKm: sum?.distance ? Number((sum.distance / 1000).toFixed(2)) : null,
      durationMin: sum?.duration ? Math.max(2, Math.round(sum.duration / 60)) : null,
    })
  } catch {
    res.status(504).json({ error: 'Routing timeout' })
  }
}
