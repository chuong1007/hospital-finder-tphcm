import { Clock, Mic, Search, X } from 'lucide-react'
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { POPULAR_SPECIALTIES, SPECIALTY_BY_ID } from '../data/specialties'
import { engine } from '../engine'
import type { SuggestItem } from '../lib/search'
import { useNavigate, useRoute } from '../router'
import { useApp } from '../store'
import { Highlight } from './Highlight'

interface SpeechRec {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}
type SpeechCtor = new () => SpeechRec

function getSpeech(): SpeechCtor | null {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/**
 * Ô tìm kiếm thống nhất: tên, mã, tuyến, chuyên khoa, phường/đường.
 * Một ô duy nhất (không chia tab); gợi ý được nhóm theo loại.
 */
export function Omnibox() {
  const route = useRoute()
  const navigate = useNavigate()
  const urlQ = route.view === 'find' ? (route.params.get('q') ?? '') : ''
  const [value, setValue] = useState(urlQ)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [listening, setListening] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recRef = useRef<SpeechRec | null>(null)
  const listId = useId()
  const recent = useApp((s) => s.recent)
  const addRecent = useApp((s) => s.addRecent)
  const clearRecent = useApp((s) => s.clearRecent)
  const origin = useApp((s) => s.origin)

  useEffect(() => setValue(urlQ), [urlQ])

  const deferred = useDeferredValue(value)
  const groups = useMemo(() => engine.suggest(deferred, origin), [deferred, origin])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])
  const speechOK = typeof window !== 'undefined' && !!getSpeech()

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Khóa cuộn nền khi overlay mobile đang mở.
  useEffect(() => {
    document.body.style.overflow = open && matchMedia('(max-width: 900px)').matches ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const run = (q: string) => {
    const t = q.trim()
    setOpen(false)
    inputRef.current?.blur()
    if (!t) {
      navigate('find')
      return
    }
    addRecent(t)
    setValue(t)
    navigate('find', { q: t })
  }

  const pick = (it: SuggestItem) => run(it.query)

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(flat.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(-1, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (active >= 0 && flat[active]) pick(flat[active])
      else run(value)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const listen = () => {
    const Ctor = getSpeech()
    if (!Ctor) return
    if (listening) {
      recRef.current?.stop()
      return
    }
    const rec = new Ctor()
    rec.lang = 'vi-VN'
    rec.interimResults = false
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? ''
      if (text) run(text.replace(/[.。]$/, ''))
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  let idx = -1
  return (
    <div ref={rootRef} className={`omni${open ? ' open' : ''}`}>
      <div className="omni-field" role="search">
        <Search aria-hidden />
        <input
          ref={inputRef}
          className="inp"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={120}
          placeholder="Tìm bệnh viện, mã, chuyên khoa (răng, ung thư, phổi…)"
          aria-label="Tìm kiếm bệnh viện, mã, tuyến hoặc chuyên khoa"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setActive(-1)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        <div className="omni-actions">
          {value && (
            <button
              type="button"
              className="btn"
              aria-label="Xóa nội dung tìm kiếm"
              onClick={() => {
                setValue('')
                inputRef.current?.focus()
              }}
            >
              <X />
            </button>
          )}
          {speechOK && (
            <button
              type="button"
              className={`btn${listening ? ' on' : ''}`}
              aria-label="Tìm bằng giọng nói"
              aria-pressed={listening}
              onClick={listen}
            >
              <Mic />
            </button>
          )}
        </div>
      </div>

      {open && (
        <>
          <div className="omni-panel-backdrop" />
          <div className="omni-panel" id={listId} role="listbox" aria-label="Gợi ý tìm kiếm">
            <button type="button" className="btn omni-close s" style={{ marginBottom: 8 }} onClick={() => setOpen(false)}>
              Đóng
            </button>
            {!deferred.trim() ? (
              <>
                {recent.length > 0 && (
                  <>
                    <div className="omni-group-title row between">
                      <span>Tìm gần đây</span>
                      <button type="button" className="btn ghost s" onClick={clearRecent}>
                        Xóa
                      </button>
                    </div>
                    {recent.map((r) => (
                      <button key={r} type="button" className="omni-item" onClick={() => run(r)}>
                        <Clock size={16} aria-hidden />
                        <span className="t">{r}</span>
                      </button>
                    ))}
                  </>
                )}
                <div className="omni-group-title">Chuyên khoa phổ biến</div>
                <div className="spec-grid">
                  {POPULAR_SPECIALTIES.map((id) => {
                    const s = SPECIALTY_BY_ID[id]
                    return (
                      <button key={id} type="button" className="spec-btn" onClick={() => run(s.aliases[0])}>
                        <span className="e" aria-hidden>
                          {s.emoji}
                        </span>
                        {s.name.split(' – ')[0]}
                      </button>
                    )
                  })}
                </div>
                <p className="meta" style={{ padding: '12px 10px 0' }}>
                  Gợi ý: gõ <b>“ung thư”</b>, <b>“79-048”</b>, <b>“tuyến cuối”</b>, <b>“răng công lập”</b>…
                </p>
              </>
            ) : flat.length === 0 ? (
              <div className="empty">
                Không có gợi ý. Nhấn Enter để tìm “{deferred}”.
              </div>
            ) : (
              groups.map((g) => (
                <div key={g.title} role="group" aria-label={g.title}>
                  <div className="omni-group-title">{g.title}</div>
                  {g.items.map((it) => {
                    idx++
                    const i = idx
                    return (
                      <button
                        key={g.title + it.label + (it.placeId ?? '')}
                        id={`${listId}-${i}`}
                        type="button"
                        role="option"
                        aria-selected={i === active}
                        className="omni-item"
                        onMouseEnter={() => setActive(i)}
                        onClick={() => pick(it)}
                      >
                        <span>
                          <span className="t">
                            <Highlight text={it.label} query={deferred} />
                          </span>
                          {it.sub && <span className="s">{it.sub}</span>}
                        </span>
                        {it.badge && (
                          <span className={`badge ${it.badge.includes('Đầu ngành') ? 'gold' : 'tc'}`}>
                            {it.badge}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
