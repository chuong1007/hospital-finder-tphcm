import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

/**
 * Tự làm sạch biến môi trường phòng trường hợp dán nhầm trên Vercel:
 * - Dán cả "VITE_SUPABASE_URL=https://..." vào ô Value
 * - Chỉ dán mã project ref "mduxlximfnjdsdrsfoiv" thay vì URL đầy đủ
 * - Dư khoảng trắng hoặc dấu ngoặc kép
 */
export function normalizeSupabaseUrl(raw: string | undefined): string | null {
  if (!raw) return null
  let v = raw.trim().replace(/^['"]|['"]$/g, '').trim()
  v = v.replace(/^VITE_SUPABASE_URL\s*=\s*/i, '').trim()
  if (!v) return null
  if (/^[a-z0-9]{15,32}$/i.test(v)) {
    v = `https://${v.toLowerCase()}.supabase.co`
  } else if (!/^https?:\/\//i.test(v) && v.includes('.supabase.co')) {
    v = `https://${v}`
  }
  try {
    const parsed = new URL(v)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.origin
  } catch {
    return null
  }
}

export function normalizeSupabaseKey(raw: string | undefined): string | null {
  if (!raw) return null
  let v = raw.trim().replace(/^['"]|['"]$/g, '').trim()
  v = v.replace(/^VITE_SUPABASE_ANON_KEY\s*=\s*/i, '').trim()
  // Nếu lỡ dán cả 2 dòng vào cùng 1 ô, tách lấy phần JWT đầu tiên
  v = v.split(/\s+/)[0] ?? ''
  return v.length >= 20 ? v : null
}

function urlFromAnonJwt(jwt: string | null): string | null {
  if (!jwt) return null
  try {
    const part = jwt.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(b64)) as { iss?: string; ref?: string }
    if (json.iss === 'supabase' && json.ref && /^[a-z0-9]{15,32}$/i.test(json.ref)) {
      return `https://${json.ref}.supabase.co`
    }
    return null
  } catch {
    return null
  }
}

const cleanKey = normalizeSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
const cleanUrl =
  normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? urlFromAnonJwt(cleanKey)

function initClient(): SupabaseClient | null {
  if (!cleanUrl || !cleanKey) return null
  try {
    return createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  } catch {
    return null
  }
}

export const supabase: SupabaseClient | null = initClient()
export const isSupabaseConfigured = Boolean(supabase)

/** Tải danh sách cơ sở đã lưu từ Supabase (bảo vệ bằng RLS theo auth.uid()). */
export async function fetchCloudSaved(user: User): Promise<{ ids: string[]; notes: Record<string, string> } | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('saved_facilities')
    .select('facility_id, note')
    .eq('user_id', user.id)
  if (error || !data) return null
  const ids: string[] = []
  const notes: Record<string, string> = {}
  for (const row of data) {
    ids.push(row.facility_id)
    if (row.note) notes[row.facility_id] = row.note
  }
  return { ids, notes }
}

/** Đồng bộ danh sách đã lưu hiện tại lên Supabase. */
export async function pushCloudSaved(user: User, ids: string[], notes: Record<string, string>): Promise<boolean> {
  if (!supabase) return false
  await supabase.from('saved_facilities').delete().eq('user_id', user.id)
  if (!ids.length) return true
  const rows = ids.slice(0, 200).map((facility_id) => ({
    user_id: user.id,
    facility_id: facility_id.slice(0, 40),
    note: (notes[facility_id] ?? '').slice(0, 300),
  }))
  const { error } = await supabase.from('saved_facilities').upsert(rows)
  return !error
}

/** Gửi góp ý / báo sai thông tin cơ sở. */
export async function submitFacilityFeedback(payload: {
  facilityId: string
  message: string
  userId?: string
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Chưa cấu hình Supabase. Góp ý tạm thời chưa gửi lên máy chủ được.' }
  }
  const msg = payload.message.trim().slice(0, 600)
  if (msg.length < 8) return { ok: false, error: 'Vui lòng mô tả cụ thể hơn (ít nhất 8 ký tự).' }
  const { error } = await supabase.from('facility_feedback').insert({
    facility_id: payload.facilityId.slice(0, 40),
    message: msg,
    user_id: payload.userId ?? null,
  })
  if (error) return { ok: false, error: 'Không gửi được góp ý, vui lòng thử lại sau.' }
  return { ok: true }
}
