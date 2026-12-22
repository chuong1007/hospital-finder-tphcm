import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'

export type ViewId = 'home' | 'find' | 'map' | 'advisor' | 'saved' | 'cost' | 'design'

export interface Route {
  view: ViewId
  params: URLSearchParams
}

const VALID_VIEWS: ViewId[] = ['find', 'map', 'advisor', 'saved', 'cost', 'design']

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '')
  const [path, qs = ''] = h.split('?')
  const view = (VALID_VIEWS.includes(path as ViewId) ? path : 'home') as ViewId
  return { view, params: new URLSearchParams(qs) }
}

const subscribe = (cb: () => void) => {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}
const snapshot = () => location.hash

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, snapshot, () => '')
  // Memoize theo chuỗi hash để không tạo lại đối tượng URLSearchParams mỗi lần render
  return useMemo(() => parse(hash), [hash])
}

export function href(view: ViewId, params?: Record<string, string>): string {
  const qs = params ? new URLSearchParams(params).toString() : ''
  return `#/${view === 'home' ? '' : view}${qs ? '?' + qs : ''}`
}

export function useNavigate() {
  return useCallback((view: ViewId, params?: Record<string, string>) => {
    location.hash = href(view, params)
  }, [])
}

/** Cuộn lên đầu khi đổi trang (không áp dụng khi chỉ đổi tham số tìm kiếm). */
export function useScrollTopOnView(view: ViewId) {
  useEffect(() => {
    scrollTo(0, 0)
  }, [view])
}
