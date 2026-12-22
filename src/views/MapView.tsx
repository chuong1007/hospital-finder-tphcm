import { Crosshair, LocateFixed, Navigation } from 'lucide-react'
import {
  Map as LibreMap,
  NavigationControl,
  type GeoJSONSource,
  type MapGeoJSONFeature,
  type MapMouseEvent,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PlaceBadges } from '../components/PlaceBadges'
import { PLACE_BY_ID, PLACES, placeMapPoint, placePoint } from '../data/places'
import { POPULAR_SPECIALTIES, SPECIALTY_BY_ID } from '../data/specialties'
import { km } from '../lib/geo'
import { addressLine, directionsUrl, fmtKm } from '../lib/labels'
import { loadWardRings, originFromPoint } from '../lib/location'
import { useApp } from '../store'

const STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/liberty'
const STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark'

function colorForPlace(id: string): string {
  const p = PLACE_BY_ID[id]
  if (!p) return '#667085'
  if (!p.inBhytList || p.level === 'S') return '#7A5AF8' // Tuyến cuối & chuyên khoa đầu ngành
  if (p.level === 'B') return '#155EEF'
  if (p.level === 'D') return '#12B76A'
  return '#667085'
}

export function MapView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LibreMap | null>(null)
  const theme = useApp((s) => s.theme)
  const origin = useApp((s) => s.origin)
  const setOrigin = useApp((s) => s.setOrigin)
  const openDetail = useApp((s) => s.openDetail)
  const showToast = useApp((s) => s.showToast)

  const [specFilter, setSpecFilter] = useState<string>('')
  const [onlyTop, setOnlyTop] = useState(false)
  const [onlyNew, setOnlyNew] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pickOriginMode, setPickOriginMode] = useState(false)
  const [mapReady, setMapReady] = useState(false)

  const visiblePlaces = useMemo(() => {
    return PLACES.filter((p) => {
      if (specFilter && !p.specialties[specFilter]) return false
      if (onlyTop && p.level !== 'S' && p.inBhytList) return false
      if (onlyNew && p.status !== 'new') return false
      return Boolean(placeMapPoint(p))
    })
  }, [specFilter, onlyTop, onlyNew])

  const geojson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: visiblePlaces.map((p) => {
        const pt = placeMapPoint(p) as [number, number]
        const isTop = !p.inBhytList || p.level === 'S'
        return {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [pt[1], pt[0]] },
          properties: {
            id: p.id,
            name: p.name,
            color: colorForPlace(p.id),
            radius: isTop ? 9 : 6,
          },
        }
      }),
    }
  }, [visiblePlaces])

  // Khởi tạo MapLibre GL
  useEffect(() => {
    if (!containerRef.current) return
    const m = new LibreMap({
      container: containerRef.current,
      style: theme === 'dark' ? STYLE_DARK : STYLE_LIGHT,
      center: origin ? [origin.point[1], origin.point[0]] : [106.695, 10.785],
      zoom: origin ? 12.8 : 11,
      attributionControl: { compact: true },
    })
    m.addControl(new NavigationControl({ showCompass: true }), 'top-right')
    mapRef.current = m

    m.on('load', () => {
      setMapReady(true)
    })

    return () => {
      setMapReady(false)
      m.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])

  // Nạp lớp dữ liệu bệnh viện, vị trí của người dùng & ranh giới phường
  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady) return

    if (!m.getSource('hospitals')) {
      m.addSource('hospitals', { type: 'geojson', data: geojson })
      m.addLayer({
        id: 'hospitals-circle',
        type: 'circle',
        source: 'hospitals',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      })

      m.on('click', 'hospitals-circle', (e: MapMouseEvent & { features?: MapGeoJSONFeature[] }) => {
        const id = e.features?.[0]?.properties?.id as string | undefined
        if (id) setSelectedId(id)
      })
      m.on('mouseenter', 'hospitals-circle', () => {
        m.getCanvas().style.cursor = 'pointer'
      })
      m.on('mouseleave', 'hospitals-circle', () => {
        m.getCanvas().style.cursor = ''
      })
    } else {
      ;(m.getSource('hospitals') as GeoJSONSource).setData(geojson)
    }
  }, [geojson, mapReady])

  // Chế độ chạm lên bản đồ để đặt vị trí
  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady) return
    const onClick = async (e: MapMouseEvent) => {
      if (!pickOriginMode) return
      const hits = m.queryRenderedFeatures(e.point, { layers: ['hospitals-circle'] })
      if (hits.length) return
      const o = await originFromPoint([e.lngLat.lat, e.lngLat.lng], 'Điểm chọn trên bản đồ', false)
      setOrigin(o)
      setPickOriginMode(false)
      showToast('Đã đặt vị trí của bạn trên bản đồ.')
    }
    m.on('click', onClick)
    return () => {
      m.off('click', onClick)
    }
  }, [pickOriginMode, mapReady, setOrigin, showToast])

  // Hiển thị điểm người dùng & đa giác phường
  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady) return

    const originData = origin
      ? {
          type: 'FeatureCollection' as const,
          features: [
            {
              type: 'Feature' as const,
              geometry: { type: 'Point' as const, coordinates: [origin.point[1], origin.point[0]] },
              properties: {},
            },
          ],
        }
      : { type: 'FeatureCollection' as const, features: [] }

    if (!m.getSource('user-origin')) {
      m.addSource('user-origin', { type: 'geojson', data: originData })
      m.addLayer({
        id: 'user-origin-dot',
        type: 'circle',
        source: 'user-origin',
        paint: {
          'circle-radius': 9,
          'circle-color': '#F04438',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
        },
      })
    } else {
      ;(m.getSource('user-origin') as GeoJSONSource).setData(originData)
    }

    if (origin) {
      m.flyTo({ center: [origin.point[1], origin.point[0]], zoom: Math.max(m.getZoom(), 12.6) })
      if (origin.wardId >= 0) {
        loadWardRings().then((rings) => {
          const poly = rings[origin.wardId]
          if (!poly || !mapRef.current) return
          const wardGeo = {
            type: 'FeatureCollection' as const,
            features: poly.map((ring) => ({
              type: 'Feature' as const,
              geometry: {
                type: 'Polygon' as const,
                coordinates: [ring.map(([lat, lon]) => [lon, lat])],
              },
              properties: {},
            })),
          }
          if (!m.getSource('ward-poly')) {
            m.addSource('ward-poly', { type: 'geojson', data: wardGeo })
            m.addLayer(
              {
                id: 'ward-poly-fill',
                type: 'fill',
                source: 'ward-poly',
                paint: { 'fill-color': '#155EEF', 'fill-opacity': 0.07 },
              },
              'hospitals-circle',
            )
            m.addLayer(
              {
                id: 'ward-poly-line',
                type: 'line',
                source: 'ward-poly',
                paint: { 'line-color': '#155EEF', 'line-width': 2 },
              },
              'hospitals-circle',
            )
          } else {
            ;(m.getSource('ward-poly') as GeoJSONSource).setData(wardGeo)
          }
        })
      }
    }
  }, [origin, mapReady])

  const useGps = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ GPS.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const o = await originFromPoint([pos.coords.latitude, pos.coords.longitude], 'Vị trí GPS', false)
        setOrigin(o)
      },
      () => showToast('Không lấy được GPS. Bạn có thể bấm “Chọn điểm trên bản đồ”.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const selected = selectedId ? PLACE_BY_ID[selectedId] : null
  const selectedDist = useMemo(() => {
    if (!selected || !origin) return undefined
    const pt = placePoint(selected)
    return pt ? km(origin.point, pt) : undefined
  }, [selected, origin])

  return (
    <section className="stack" style={{ gap: 12 }}>
      <div className="row between">
        <div>
          <h1>Bản đồ bệnh viện TP.HCM</h1>
          <p className="meta">
            Đang hiển thị <b>{visiblePlaces.length}</b> cơ sở · Chạm vào chấm màu để xem thẻ bệnh viện
          </p>
        </div>
        <div className="row">
          <button className="btn s" onClick={useGps}>
            <LocateFixed /> GPS của tôi
          </button>
          <button
            className={`btn s${pickOriginMode ? ' on' : ''}`}
            onClick={() => setPickOriginMode((v) => !v)}
          >
            <Crosshair /> {pickOriginMode ? 'Chạm vào bản đồ…' : 'Chọn điểm trên bản đồ'}
          </button>
        </div>
      </div>

      {/* Bộ lọc nhanh trên bản đồ */}
      <div className="chip-scroll">
        <button className={`chip${!specFilter && !onlyTop && !onlyNew ? ' on' : ''}`} onClick={() => { setSpecFilter(''); setOnlyTop(false); setOnlyNew(false) }}>
          Tất cả
        </button>
        <button className={`chip${onlyTop ? ' on' : ''}`} onClick={() => setOnlyTop((v) => !v)}>
          ★ Tuyến cuối & Chuyên khoa
        </button>
        <button className={`chip${onlyNew ? ' on' : ''}`} onClick={() => setOnlyNew((v) => !v)}>
          Nhận đăng ký mới
        </button>
        {POPULAR_SPECIALTIES.slice(0, 8).map((id) => {
          const s = SPECIALTY_BY_ID[id]
          return (
            <button
              key={id}
              className={`chip${specFilter === id ? ' on' : ''}`}
              onClick={() => setSpecFilter((cur) => (cur === id ? '' : id))}
            >
              {s.emoji} {s.name.split(' – ')[0]}
            </button>
          )
        })}
      </div>

      <div className="map-wrap">
        <div ref={containerRef} className="map-canvas" />
        {selected && (
          <div className="card map-sheet">
            <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <div>
                <b>{selected.name}</b>
                <div className="meta">{addressLine(selected)}</div>
              </div>
              {selectedDist !== undefined && <span className="dist">{fmtKm(selectedDist)}</span>}
            </div>
            <div style={{ margin: '8px 0' }}>
              <PlaceBadges place={selected} spec={specFilter ? selected.specialties[specFilter] : undefined} />
            </div>
            <div className="row">
              <button className="btn s p" onClick={() => openDetail(selected.id)}>
                Xem chi tiết
              </button>
              <a
                className="btn s"
                target="_blank"
                rel="noopener noreferrer"
                href={directionsUrl(selected, origin)}
              >
                <Navigation /> Chỉ đường
              </a>
              <button className="btn s ghost" onClick={() => setSelectedId(null)}>
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="legend">
        <span>
          <i style={{ background: '#7A5AF8' }} /> Tuyến cuối & Chuyên khoa đầu ngành
        </span>
        <span>
          <i style={{ background: '#155EEF' }} /> Cấp cơ bản
        </span>
        <span>
          <i style={{ background: '#12B76A' }} /> Cấp ban đầu
        </span>
        <span>
          <i style={{ background: '#F04438' }} /> Vị trí của bạn
        </span>
      </div>
    </section>
  )
}
