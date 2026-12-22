import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Origin } from './lib/types'

type Theme = 'light' | 'dark'

interface AppState {
  theme: Theme
  saved: string[]
  notes: Record<string, string>
  compare: string[]
  recent: string[]
  origin: Origin | null
  toast: string | null
  detailId: string | null
  compareOpen: boolean
  emergencyOpen: boolean
  authOpen: boolean
  locationOpen: boolean
  openDetail: (id: string | null) => void
  setCompareOpen: (v: boolean) => void
  setEmergencyOpen: (v: boolean) => void
  setAuthOpen: (v: boolean) => void
  setLocationOpen: (v: boolean) => void
  setTheme: (t: Theme) => void
  toggleSaved: (id: string) => void
  setNote: (id: string, note: string) => void
  mergeCloudSaved: (ids: string[], notes: Record<string, string>) => void
  toggleCompare: (id: string) => void
  clearCompare: () => void
  addRecent: (q: string) => void
  clearRecent: () => void
  setOrigin: (o: Origin | null) => void
  showToast: (m: string) => void
  wipeLocalData: () => void
}

const systemTheme = (): Theme =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

let toastTimer: ReturnType<typeof setTimeout> | undefined

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      theme: systemTheme(),
      saved: [],
      notes: {},
      compare: [],
      recent: [],
      origin: null,
      toast: null,
      detailId: null,
      compareOpen: false,
      emergencyOpen: false,
      authOpen: false,
      locationOpen: false,
      openDetail: (detailId) => set({ detailId }),
      setCompareOpen: (compareOpen) => set({ compareOpen }),
      setEmergencyOpen: (emergencyOpen) => set({ emergencyOpen }),
      setAuthOpen: (authOpen) => set({ authOpen }),
      setLocationOpen: (locationOpen) => set({ locationOpen }),
      setTheme: (theme) => set({ theme }),
      toggleSaved: (id) => {
        const has = get().saved.includes(id)
        set({ saved: has ? get().saved.filter((x) => x !== id) : [...get().saved, id] })
      },
      setNote: (id, note) =>
        set({ notes: { ...get().notes, [id]: note.slice(0, 300) } }),
      mergeCloudSaved: (ids, cloudNotes) => {
        const merged = Array.from(new Set([...get().saved, ...ids]))
        set({ saved: merged, notes: { ...cloudNotes, ...get().notes } })
      },
      toggleCompare: (id) => {
        const cur = get().compare
        if (cur.includes(id)) {
          set({ compare: cur.filter((x) => x !== id) })
        } else if (cur.length >= 3) {
          get().showToast('Chỉ so sánh tối đa 3 cơ sở cùng lúc.')
        } else {
          const next = [...cur, id]
          set({ compare: next })
          if (next.length === 1) {
            get().showToast('Đã chọn 1/3 để so sánh. Chọn thêm ít nhất 1 cơ sở nữa nhé!')
          } else {
            get().showToast(`Đã chọn ${next.length}/3 cơ sở — bấm “So sánh ngay” ở thanh bên dưới.`)
          }
        }
      },
      clearCompare: () => set({ compare: [], compareOpen: false }),
      addRecent: (q) => {
        const t = q.trim()
        if (t.length < 2) return
        set({ recent: [t, ...get().recent.filter((x) => x !== t)].slice(0, 6) })
      },
      clearRecent: () => set({ recent: [] }),
      setOrigin: (origin) => set({ origin }),
      showToast: (m) => {
        set({ toast: m })
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => set({ toast: null }), 3500)
      },
      wipeLocalData: () =>
        set({ saved: [], notes: {}, compare: [], recent: [], origin: null }),
    }),
    {
      name: 'hf.state.v1',
      // Chỉ lưu dữ liệu cá nhân cần giữ; vị trí được lưu cục bộ trên máy, không gửi đi đâu.
      partialize: (s) => ({
        theme: s.theme,
        saved: s.saved,
        notes: s.notes,
        recent: s.recent,
        origin: s.origin,
      }),
    },
  ),
)
