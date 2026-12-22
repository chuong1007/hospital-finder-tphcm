-- ============================================================================
-- Hospital Finder TP.HCM v2 – Supabase Schema & Row-Level Security (RLS)
-- Chạy một lần trong Supabase Dashboard → SQL Editor
-- ============================================================================

-- 1. Bảng lưu danh sách bệnh viện yêu thích & ghi chú riêng của người dùng
create table if not exists public.saved_facilities (
  user_id uuid not null references auth.users(id) on delete cascade,
  facility_id text not null check (char_length(facility_id) between 1 and 40),
  note text not null default '' check (char_length(note) <= 300),
  updated_at timestamptz not null default now(),
  primary key (user_id, facility_id)
);

alter table public.saved_facilities enable row level security;

-- Mặc định từ chối tất cả; chỉ chủ sở hữu (auth.uid() = user_id) mới được đọc/ghi/xóa
create policy "saved_select_own"
  on public.saved_facilities for select
  using (auth.uid() = user_id);

create policy "saved_insert_own"
  on public.saved_facilities for insert
  with check (auth.uid() = user_id);

create policy "saved_update_own"
  on public.saved_facilities for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "saved_delete_own"
  on public.saved_facilities for delete
  using (auth.uid() = user_id);

-- 2. Bảng nhận góp ý / báo sai thông tin cơ sở y tế
create table if not exists public.facility_feedback (
  id bigint generated always as identity primary key,
  facility_id text not null check (char_length(facility_id) between 1 and 40),
  message text not null check (char_length(message) between 8 and 600),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.facility_feedback enable row level security;

-- Cho phép người dùng (ẩn danh hoặc đã đăng nhập) gửi báo sai; KHÔNG cho phép client đọc lại danh sách góp ý
create policy "feedback_insert_public"
  on public.facility_feedback for insert
  with check (
    user_id is null or auth.uid() = user_id
  );

-- 3. Hàm ping nhẹ cho GitHub Actions keep-alive (giữ gói Supabase Free không ngủ sau 7 ngày)
create or replace function public.healthcheck_ping()
returns text
language sql
security definer
set search_path = public
as $$
  select 'ok'::text;
$$;

grant execute on function public.healthcheck_ping() to anon, authenticated;
