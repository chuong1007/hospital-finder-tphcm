import { LocateFixed, MapPin, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { wardName, WARDS } from '../data/places'
import { originFromPoint, resolveAddress } from '../lib/location'
import { useApp } from '../store'

/** Hộp thoại chọn / đổi / bỏ vị trí hiện tại (mở khi bấm vào địa chỉ trên thanh đầu trang). */
export function LocationDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.locationOpen)
  const setOpen = useApp((s) => s.setLocationOpen)
  const origin = useApp((s) => s.origin)
  const setOrigin = useApp((s) => s.setOrigin)
  const showToast = useApp((s) => s.showToast)

  const [addr, setAddr] = useState('')
  const [wardId, setWardId] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const sortedWards = useMemo(
    () => [...WARDS].sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })),
    [],
  )

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setAddr('')
      setWardId(origin && origin.wardId >= 0 ? String(origin.wardId) : '')
      setStatus('')
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open, origin])

  const submitAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addr.trim()) return
    setBusy(true)
    setStatus('Đang xác định địa chỉ…')
    const res = await resolveAddress(addr)
    setBusy(false)
    if (res.origin) {
      setOrigin(res.origin)
      showToast(`Đã đổi vị trí sang ${res.origin.wardId >= 0 ? wardName(res.origin.wardId) : res.origin.label}.`)
      setOpen(false)
    } else {
      setStatus(res.error ?? 'Không tìm thấy địa chỉ này.')
    }
  }

  const pickWard = (idStr: string) => {
    setWardId(idStr)
    if (idStr === '') return
    const w = WARDS[Number(idStr)]
    if (!w) return
    setOrigin({ point: w.center, label: w.fullName, wardId: w.id, approx: true })
    showToast(`Đã đổi vị trí sang ${w.fullName}.`)
    setOpen(false)
  }

  const useGps = () => {
    if (!navigator.geolocation) {
      setStatus('Trình duyệt không hỗ trợ định vị GPS.')
      return
    }
    setBusy(true)
    setStatus('Đang lấy vị trí GPS…')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const o = await originFromPoint([pos.coords.latitude, pos.coords.longitude], 'Vị trí hiện tại (GPS)', false)
        setOrigin(o)
        setBusy(false)
        showToast('Đã cập nhật theo vị trí GPS hiện tại.')
        setOpen(false)
      },
      () => {
        setBusy(false)
        setStatus('Chưa lấy được GPS. Bạn có thể nhập địa chỉ hoặc chọn phường/xã bên dưới.')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const clearLocation = () => {
    setOrigin(null)
    showToast('Đã bỏ vị trí đã ghim.')
    setOpen(false)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="loc-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}
    >
      <div className="sheet-grip" aria-hidden />
      <div className="stack">
        <div>
          <h2 id="loc-title" style={{ margin: 0 }}>
            Đổi vị trí của bạn
          </h2>
          {origin && (
            <p className="meta" style={{ marginTop: 4 }}>
              Đang ghim: <b>{origin.wardId >= 0 ? wardName(origin.wardId) : origin.label}</b>
              {origin.approx ? ' (tâm phường)' : ''}
            </p>
          )}
        </div>

        <form onSubmit={submitAddress} className="stack">
          <div>
            <label htmlFor="loc-addr">Nhập địa chỉ mới</label>
            <input
              id="loc-addr"
              className="inp"
              placeholder="Số nhà, tên đường, phường (vd: 120 Hồng Bàng, Chợ Lớn)…"
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
            />
          </div>
          <div className="row">
            <button type="submit" className="btn p" style={{ flex: 1 }} disabled={busy || !addr.trim()}>
              <MapPin /> Đặt địa chỉ này
            </button>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={useGps} disabled={busy}>
              <LocateFixed /> Dùng GPS hiện tại
            </button>
          </div>
        </form>

        <div>
          <label htmlFor="loc-ward">Hoặc chọn nhanh phường / xã</label>
          <select id="loc-ward" value={wardId} onChange={(e) => pickWard(e.target.value)}>
            <option value="">-- Chọn phường / xã TP.HCM --</option>
            {sortedWards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.fullName}
              </option>
            ))}
          </select>
        </div>

        {status && <div className="meta">{status}</div>}

        <div className="row between" style={{ marginTop: 4 }}>
          {origin ? (
            <button type="button" className="btn s danger" onClick={clearLocation}>
              <Trash2 /> Bỏ ghim vị trí
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn s" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
