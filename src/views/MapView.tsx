import { Crosshair, LocateFixed, Navigation } from 'lucide-react'
import {
  Map as LibreMap,
  NavigationControl,
  type GeoJSONSource,
  type MapGeoJSONFeature,
  type MapMouseEvent,
  type StyleSpecification,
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

/**
 * Tile bản đồ miễn phí 100%, KHÔNG cần API key:
 * - Light: Esri World Street Map (siêu nhanh, rõ tên đường/phường TP.HCM)
 * - Dark: Esri Dark Gray Canvas + lớp nhãn đường
 * - Dự phòng: OpenStreetMap HOT (không API key)
 */
function buildMapStyle(dark: boolean): StyleSpecification {
  if (dark) {
    return {
      version: 8,
      sources: {
        esriDark: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '© Esri, OpenStreetMap contributors',
        },
        esriDarkLabels: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
        },
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#1e293b' } },
        { id: 'esri-dark-base', type: 'raster', source: 'esriDark', minzoom: 0, maxzoom: 19 },
        { id: 'esri-dark-labels', type: 'raster', source: 'esriDarkLabels', minzoom: 0, maxzoom: 19 },
      ],
    }
  }
  return {
    version: 8,
    sources: {
      osmHot: {
        type: 'raster',
        tiles: [
          'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
          'https://b.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors · HOT',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#f1f5f9' } },
      { id: 'osm-hot', type: 'raster', source: 'osmHot', minzoom: 0, maxzoom: 19 },
    ],
  }
}

function buildEsriStreetStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      esri: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '© Esri, OpenStreetMap contributors',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#f1f5f9' } },
      { id: 'esri-street', type: 'raster', source: 'esri', minzoom: 0, maxzoom: 19 },
    ],
  }
}

function colorForPlace(id: string): string {
  const p = PLACE_BY_ID[id]
  if (!p) return '#667085'
  if (!p.inBhytList || p.level === 'S') return '#E11D48' // Đỏ Tuyến cuối & Chuyên khoa đầu ngành
  if (p.level === 'B') return '#155EEF' // Blue Cấp cơ bản
  if (p.level === 'D') return '#059669' // Green Cấp ban đầu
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
  const [useEsriAlt, setUseEsriAlt] = useState(false)

  const visiblePlaces = useMemo(() => {
    return PLACES.filter((p) => {
      if (specFilter && !p.specialties[specFilter]) return false
      if (onlyTop && p.level !== 'S' && p.inBhytList) return false
      if (onlyNew && p.status !== 'new') return false
      return Boolean(placeMapPoint(p))
    })
  }, [specFilter, onlyTop, onlyNew])

  const geojson = useMemo(() => {
    const ordered = [...visiblePlaces].sort(
      (a, b) => Number(!a.inBhytList || a.level === 'S') - Number(!b.inBhytList || b.level === 'S'),
    )
    return {
      type: 'FeatureCollection' as const,
      features: ordered.map((p) => {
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

  // Khởi tạo MapLibre GL bằng tile miễn phí không API key (bỏ Carto)
  useEffect(() => {
    if (!containerRef.current) return
    const style =
      theme === 'dark' ? buildMapStyle(true) : useEsriAlt ? buildEsriStreetStyle() : buildMapStyle(false)

    const m = new LibreMap({
      container: containerRef.current,
      style,
      center: origin ? [origin.point[1], origin.point[0]] : [106.695, 10.785],
      zoom: origin ? 13 : 11.4,
      attributionControl: { compact: true },
    })
    m.addControl(new NavigationControl({ showCompass: true }), 'top-right')
    mapRef.current = m

    let tileErrors = 0
    m.on('load', () => {
      setMapReady(true)
      m.resize()
    })
    m.on('error', () => {
      tileErrors++
      if (tileErrors >= 3 && theme !== 'dark' && !useEsriAlt) {
        setUseEsriAlt(true)
      }
    })

    return () => {
      setMapReady(false)
      m.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, useEsriAlt])

  // Nạp lớp dữ liệu bệnh viện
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
      const hits = m.getLayer('hospitals-circle')
        ? m.queryRenderedFeatures(e.point, { layers: ['hospitals-circle'] })
        : []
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
        id: 'user-origin-halo',
        type: 'circle',
        source: 'user-origin',
        paint: {
          'circle-radius': 16,
          'circle-color': '#F59E0B',
          'circle-opacity': 0.25,
        },
      })
      m.addLayer({
        id: 'user-origin-dot',
        type: 'circle',
        source: 'user-origin',
        paint: {
          'circle-radius': 9,
          'circle-color': '#F59E0B',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
        },
      })
    } else {
      ;(m.getSource('user-origin') as GeoJSONSource).setData(originData)
    }

    if (origin) {
      m.flyTo({ center: [origin.point[1], origin.point[0]], zoom: Math.max(m.getZoom(), 12.8) })
      if (origin.wardId >= 0) {
        loadWardRings().then((rings) => {
          const poly = rings[origin.wardId]
          const cur = mapRef.current
          if (!poly || !cur) return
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
          if (!cur.getSource('ward-poly')) {
            cur.addSource('ward-poly', { type: 'geojson', data: wardGeo })
            const before = cur.getLayer('hospitals-circle') ? 'hospitals-circle' : undefined
            cur.addLayer(
              {
                id: 'ward-poly-fill',
                type: 'fill',
                source: 'ward-poly',
                paint: { 'fill-color': '#155EEF', 'fill-opacity': 0.08 },
              },
              before,
            )
            cur.addLayer(
              {
                id: 'ward-poly-line',
                type: 'line',
                source: 'ward-poly',
                paint: { 'line-color': '#155EEF', 'line-width': 2 },
              },
              before,
            )
          } else {
            ;(cur.getSource('ward-poly') as GeoJSONSource).setData(wardGeo)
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
          <button type="button" className="btn s" onClick={useGps}>
            <LocateFixed /> GPS của tôi
          </button>
          <button
            type="button"
            className={`btn s${pickOriginMode ? ' on' : ''}`}
            onClick={() => setPickOriginMode((v) => !v)}
          >
            <Crosshair /> {pickOriginMode ? 'Chạm vào bản đồ…' : 'Chọn điểm trên bản đồ'}
          </button>
        </div>
      </div>

      {/* Bộ lọc nhanh trên bản đồ */}
      <div className="chip-scroll">
        <button
          type="button"
          className={`chip${!specFilter && !onlyTop && !onlyNew ? ' on' : ''}`}
          onClick={() => {
            setSpecFilter('')
            setOnlyTop(false)
            setOnlyNew(false)
          }}
        >
          Tất cả
        </button>
        <button type="button" className={`chip${onlyTop ? ' on' : ''}`} onClick={() => setOnlyTop((v) => !v)}>
          ★ Tuyến cuối & Chuyên khoa
        </button>
        <button type="button" className={`chip${onlyNew ? ' on' : ''}`} onClick={() => setOnlyNew((v) => !v)}>
          Nhận đăng ký mới
        </button>
        {POPULAR_SPECIALTIES.slice(0, 8).map((id) => {
          const s = SPECIALTY_BY_ID[id]
          return (
            <button
              key={id}
              type="button"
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
              <button type="button" className="btn s p" onClick={() => openDetail(selected.id)}>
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
              <button type="button" className="btn s ghost" onClick={() => setSelectedId(null)}>
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="legend">
        <span>
          <i style={{ background: '#E11D48' }} /> Tuyến cuối & Chuyên khoa đầu ngành
        </span>
        <span>
          <i style={{ background: '#155EEF' }} /> Cấp cơ bản
        </span>
        <span>
          <i style={{ background: '#059669' }} /> Cấp ban đầu
        </span>
        <span>
          <i style={{ background: '#F59E0B' }} /> Vị trí của bạn
        </span>
      </div>
    </section>
  )
}
