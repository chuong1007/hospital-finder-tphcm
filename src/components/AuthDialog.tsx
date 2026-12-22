import type { User } from '@supabase/supabase-js'
import { Cloud, LogOut, ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { fetchCloudSaved, isSupabaseConfigured, pushCloudSaved, supabase } from '../lib/supabase'
import { useApp } from '../store'

/**
 * Tài khoản & Quyền riêng tư:
 * - Đồng bộ danh sách đã lưu qua Supabase (Google OAuth hoặc Magic Link email)
 * - Không bắt buộc đăng nhập để dùng app
 * - Tuân thủ Nghị định 13/2023: giải thích dữ liệu lưu trữ + nút Xóa toàn bộ dữ liệu cá nhân
 */
export function AuthDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.authOpen)
  const setOpen = useApp((s) => s.setAuthOpen)
  const saved = useApp((s) => s.saved)
  const notes = useApp((s) => s.notes)
  const mergeCloudSaved = useApp((s) => s.mergeCloudSaved)
  const wipeLocalData = useApp((s) => s.wipeLocalData)
  const showToast = useApp((s) => s.showToast)

  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user)
        fetchCloudSaved(data.user).then((res) => res && mergeCloudSaved(res.ids, res.notes))
      }
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      const u = session?.user ?? null
      setUser(u)
      if (u) fetchCloudSaved(u).then((res) => res && mergeCloudSaved(res.ids, res.notes))
    })
    return () => sub.subscription.unsubscribe()
  }, [mergeCloudSaved])

  // Tự đẩy danh sách lên đám mây khi người dùng đã đăng nhập và đổi danh sách đã lưu
  useEffect(() => {
    if (!user || !supabase) return
    const t = setTimeout(() => {
      pushCloudSaved(user, saved, notes)
    }, 800)
    return () => clearTimeout(t)
  }, [user, saved, notes])

  const sendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !email.trim()) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    if (error) showToast('Không gửi được liên kết đăng nhập: ' + error.message)
    else showToast('Đã gửi liên kết đăng nhập vào email của bạn.')
  }

  const signInGoogle = async () => {
    if (!supabase) return
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
  }

  const signOut = async () => {
    await supabase?.auth.signOut()
    setUser(null)
    showToast('Đã đăng xuất.')
  }

  const deleteEverything = async () => {
    if (!confirm('Xóa toàn bộ danh sách đã lưu, lịch sử tìm kiếm và vị trí trên thiết bị này (cùng dữ liệu đã đồng bộ nếu đang đăng nhập)?')) {
      return
    }
    if (user && supabase) {
      await supabase.from('saved_facilities').delete().eq('user_id', user.id)
      await supabase.auth.signOut()
      setUser(null)
    }
    wipeLocalData()
    showToast('Đã xóa toàn bộ dữ liệu cá nhân.')
    setOpen(false)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="auth-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}
    >
      <div className="sheet-grip" aria-hidden />
      <div className="stack">
        <h2 id="auth-title" style={{ margin: 0 }}>
          Đồng bộ & Quyền riêng tư
        </h2>

        {isSupabaseConfigured ? (
          user ? (
            <div className="card" style={{ background: 'var(--ok-s)', borderColor: 'var(--ok)' }}>
              <p>
                <Cloud size={16} style={{ verticalAlign: 'middle' }} /> Đang đồng bộ với tài khoản{' '}
                <b>{user.email}</b>
              </p>
              <p className="meta" style={{ marginTop: 4 }}>
                Đang lưu {saved.length} cơ sở. Thay đổi tự động đồng bộ giữa điện thoại và máy tính.
              </p>
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn s" onClick={signOut}>
                  <LogOut /> Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <div className="card stack">
              <p className="meta">
                Đăng nhập để đồng bộ danh sách bệnh viện đã lưu và ghi chú cá nhân giữa điện thoại và máy tính
                (không bắt buộc).
              </p>
              <button type="button" className="btn" onClick={signInGoogle}>
                Đăng nhập nhanh với Google
              </button>
              <form onSubmit={sendMagicLink} className="stack">
                <div>
                  <label htmlFor="auth-email">Hoặc nhận liên kết đăng nhập qua Email</label>
                  <input
                    id="auth-email"
                    className="inp"
                    type="email"
                    required
                    placeholder="ban@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button className="btn p" type="submit" disabled={busy}>
                  {busy ? 'Đang gửi…' : 'Gửi liên kết Magic Link'}
                </button>
              </form>
            </div>
          )
        ) : (
          <div className="alert info">
            <b>Chế độ lưu cục bộ trên trình duyệt.</b> Dữ liệu đã lưu đang nằm an toàn ngay trên thiết bị của bạn.
            Khi gắn khóa <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> trên Vercel, tính năng
            đăng nhập đồng bộ đa thiết bị sẽ tự động bật.
          </div>
        )}

        <div className="card stack">
          <div className="row">
            <ShieldCheck size={18} color="var(--ok)" />
            <b>Cam kết bảo mật & dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP)</b>
          </div>
          <ul className="meta" style={{ paddingLeft: 18, display: 'grid', gap: 4 }}>
            <li>Vị trí GPS chỉ dùng để tính khoảng cách và xác định phường ngay trên thiết bị, không lưu nhật ký theo dõi trên máy chủ.</li>
            <li>Khi đăng nhập, dữ liệu đã lưu được bảo vệ bằng Row-Level Security (chỉ tài khoản của bạn mới đọc/sửa được).</li>
            <li>Thông tin chuyên khoa và chi phí BHYT chỉ mang tính tham khảo, không thay thế tư vấn y tế.</li>
          </ul>
          <div>
            <button type="button" className="btn s danger" onClick={deleteEverything}>
              <Trash2 /> Xóa toàn bộ dữ liệu cá nhân của tôi
            </button>
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
