import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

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
  // Xóa những cơ sở đã bỏ lưu rồi upsert danh sách hiện tại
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
