# Hospital Finder TP.HCM v2

Ứng dụng web PWA tìm bệnh viện thông minh tại TP.HCM (mở rộng), kết hợp:
- **419 cơ sở đăng ký KCB BHYT ban đầu** (theo Phụ lục 1 BHXH TP.HCM Quý IV/2026).
- **Thư mục & xếp hạng chuyên khoa** các bệnh viện đầu ngành (Ung Bướu, Chợ Rẫy, Răng Hàm Mặt, Phạm Ngọc Thạch, Từ Dũ, Nhi Đồng, Mắt, Da Liễu, Tai Mũi Họng, Tâm Anh, FV, Vinmec…).
- **Omnibox một ô duy nhất**: gõ tên, mã (`79-048`), tuyến (`tuyến cuối`), hoặc bất kỳ chuyên khoa/triệu chứng (`ung thư`, `răng`, `đại tràng`, `tiêu hóa`, `phổi`…) sẽ tự động xếp từ bệnh viện chuyên môn cao nhất trở xuống.
- **Bản đồ Vector MapLibre GL + OpenFreeMap** (miễn phí 100%, không cần API key).
- **Trợ lý 4 bước chọn nơi đăng ký KCB**, **Chế độ Khẩn cấp 115**, **Máy tính chi phí BHYT**, **PWA cài lên điện thoại chạy offline**.

---

## 1. Chạy trên máy cá nhân (Local)

```bash
cd hospital-finder
npm install
npm run dev
```

Mở trình duyệt tại: **http://localhost:5173**

Chạy kiểm thử tự động:

```bash
npx vitest run
npm run build
```

---

## 2. Đưa lên GitHub + Vercel + Supabase (Miễn phí 100%, dùng mượt trên điện thoại)

### Bước 1: Tạo Supabase (Miễn phí – đồng bộ danh sách đã lưu & nhận góp ý)
1. Vào [supabase.com](https://supabase.com) → Tạo project miễn phí mới.
2. Mở **SQL Editor** → Dán toàn bộ nội dung tệp [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql) → Bấm **Run** (bật sẵn Row-Level Security).
3. Vào **Project Settings → API**, lấy 2 giá trị:
   - `Project URL` → dùng cho `VITE_SUPABASE_URL`
   - `anon public key` → dùng cho `VITE_SUPABASE_ANON_KEY` *(không dùng `service_role`!)*

### Bước 2: Đẩy mã nguồn lên GitHub
```bash
cd hospital-finder
git init
git add .
git commit -m "feat: Hospital Finder TPHCM v2"
# Tạo repo mới trên GitHub rồi gắn remote:
git branch -M main
git remote add origin https://github.com/<tai-khoan-cua-ban>/hospital-finder-tphcm.git
git push -u origin main
```
*(Tùy chọn)* Vào GitHub Repo → **Settings → Secrets and variables → Actions**, thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` để workflow [`.github/workflows/supabase-keepalive.yml`](./.github/workflows/supabase-keepalive.yml) tự ping 3 ngày/lần, giữ gói Supabase Free không bị ngủ sau 7 ngày.

### Bước 3: Deploy lên Vercel (`*.vercel.app`)
1. Vào [vercel.com](https://vercel.com) (gói **Hobby – miễn phí cho cá nhân**) → **Add New Project** → Chọn repo GitHub vừa đẩy.
2. Trong mục **Environment Variables**, thêm:
   - `VITE_SUPABASE_URL` = URL Supabase của bạn
   - `VITE_SUPABASE_ANON_KEY` = Anon key của bạn
   - *(Tùy chọn)* `ORS_API_KEY` = Khóa miễn phí từ [openrouteservice.org](https://openrouteservice.org)
3. Bấm **Deploy** → Sau ~45 giây bạn có ngay tên miền `https://<ten-app>.vercel.app` có HTTPS.
4. Mở link đó bằng Safari (iPhone) hoặc Chrome (Android) → Bấm **Chia sẻ → Thêm vào Màn hình chính (Add to Home Screen)** để dùng như ứng dụng gốc trên điện thoại ở bất kỳ đâu!
