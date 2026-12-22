import {
  Bookmark,
  Calculator,
  Cloud,
  LayoutGrid,
  Map as MapIcon,
  Moon,
  Palette,
  PhoneCall,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { AuthDialog } from './components/AuthDialog'
import { CompareDialog } from './components/CompareDialog'
import { DetailDialog } from './components/DetailDialog'
import { EmergencyDialog } from './components/EmergencyDialog'
import { Omnibox } from './components/Omnibox'
import { wardName } from './data/places'
import { href, useRoute, useScrollTopOnView, type ViewId } from './router'
import { useApp } from './store'
import { AdvisorView } from './views/AdvisorView'
import { CostView } from './views/CostView'
import { DesignView } from './views/DesignView'
import { FindView } from './views/FindView'
import { HomeView } from './views/HomeView'
import { SavedView } from './views/SavedView'

const LazyMapView = lazy(() => import('./views/MapView').then((m) => ({ default: m.MapView })))

const SIDE_ITEMS: { id: ViewId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'home', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'find', label: 'Tìm bệnh viện', icon: Search },
  { id: 'map', label: 'Bản đồ', icon: MapIcon },
  { id: 'advisor', label: 'Trợ lý chọn nơi KCB', icon: Sparkles },
  { id: 'cost', label: 'Chi phí BHYT', icon: Calculator },
  { id: 'saved', label: 'Đã lưu', icon: Bookmark },
  { id: 'design', label: 'Design System', icon: Palette },
]

const MOBILE_ITEMS: { id: ViewId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'home', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'find', label: 'Tìm kiếm', icon: Search },
  { id: 'map', label: 'Bản đồ', icon: MapIcon },
  { id: 'saved', label: 'Đã lưu', icon: Bookmark },
  { id: 'cost', label: 'Chi phí', icon: Calculator },
]

export function App() {
  const { view } = useRoute()
  useScrollTopOnView(view)

  const theme = useApp((s) => s.theme)
  const setTheme = useApp((s) => s.setTheme)
  const savedCount = useApp((s) => s.saved.length)
  const origin = useApp((s) => s.origin)
  const toast = useApp((s) => s.toast)
  const setEmergencyOpen = useApp((s) => s.setEmergencyOpen)
  const setAuthOpen = useApp((s) => s.setAuthOpen)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const stale = new Date() >= new Date(2027, 0, 1)

  return (
    <div className="app">
      {/* Thanh bên cho màn hình lớn */}
      <aside className="side">
        <a href={href('home')} className="logo">
          <i>+</i> Hospital Finder
        </a>
        {SIDE_ITEMS.map(({ id, label, icon: Icon }) => (
          <a key={id} href={href(id)} className={`nav${view === id ? ' on' : ''}`}>
            <Icon aria-hidden />
            <span>{label}</span>
            {id === 'saved' && <em>{savedCount}</em>}
          </a>
        ))}

        <div className="src">
          <b>Nguồn dữ liệu</b>
          <br />
          BHXH TP.HCM, Phụ lục 1, danh sách cơ sở nhận đăng ký KCB ban đầu Quý IV/2026 + Thư mục chuyên khoa biên tập.
        </div>
      </aside>

      <div>
        {/* Thanh đầu trang cố định với Omnibox */}
        <header className="topbar">
          <div className="grow">
            <Omnibox />
          </div>
          <div className="where">
            {origin
              ? `📍 ${origin.wardId >= 0 ? wardName(origin.wardId) : origin.label}`
              : 'Chưa chọn vị trí'}
          </div>
          <button
            type="button"
            className="btn icon-btn"
            style={{ color: '#D92D20', borderColor: '#FDA29B' }}
            aria-label="Hỗ trợ cấp cứu 115"
            title="Cấp cứu 115 / Bệnh viện trực 24/24"
            onClick={() => setEmergencyOpen(true)}
          >
            <PhoneCall />
          </button>
          <button
            type="button"
            className="btn icon-btn"
            aria-label="Đồng bộ đám mây & quyền riêng tư"
            title="Đồng bộ đám mây & quyền riêng tư"
            onClick={() => setAuthOpen(true)}
          >
            <Cloud />
          </button>
          <button
            type="button"
            className="btn icon-btn"
            aria-label="Đổi giao diện sáng / tối"
            title="Đổi giao diện sáng / tối"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
        </header>

        <main>
          {stale && (
            <div className="alert" style={{ marginBottom: 16 }}>
              Dữ liệu KCB ban đầu hiện là danh sách Quý IV/2026 và có thể đã được cập nhật ở quý mới. Hãy đối chiếu thêm
              thông báo mới nhất của BHXH TP.HCM trước khi đổi nơi đăng ký.
            </div>
          )}

          {view === 'home' && <HomeView />}
          {view === 'find' && <FindView />}
          {view === 'advisor' && <AdvisorView />}
          {view === 'cost' && <CostView />}
          {view === 'saved' && <SavedView />}
          {view === 'design' && <DesignView />}
          {view === 'map' && (
            <Suspense
              fallback={
                <div className="card stack">
                  <div className="skeleton" style={{ height: 28, width: 220 }} />
                  <div className="skeleton" style={{ height: 420 }} />
                </div>
              }
            >
              <LazyMapView />
            </Suspense>
          )}

          <footer className="disclaimer-bar">
            <span>
              ⚠️ Thông tin xếp hạng chuyên khoa và ước tính chi phí chỉ mang tính tham khảo, không thay thế tư vấn y tế.
              Khẩn cấp gọi <b>115</b>.
            </span>
            <a href={href('design')}>Design System</a>
          </footer>
        </main>
      </div>

      {/* Thanh điều hướng dưới cùng trên điện thoại */}
      <nav className="mobile-nav" aria-label="Điều hướng chính">
        {MOBILE_ITEMS.map(({ id, label, icon: Icon }) => (
          <a key={id} href={href(id)} className={`nav${view === id ? ' on' : ''}`}>
            <Icon aria-hidden />
            <span>{label}</span>
            {id === 'saved' && savedCount > 0 && <em>{savedCount}</em>}
          </a>
        ))}
      </nav>

      <DetailDialog />
      <CompareDialog />
      <EmergencyDialog />
      <AuthDialog />

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
