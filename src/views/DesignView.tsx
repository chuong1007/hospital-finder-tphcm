const SWATCHES = [
  ['Brand', '--brand'],
  ['Brand Soft', '--brand-s'],
  ['Tuyến cuối (Purple)', '--top'],
  ['Tuyến cuối Soft', '--top-s'],
  ['Thành công / Mở', '--ok'],
  ['Cảnh báo', '--warn-t'],
  ['Khẩn cấp', '--err'],
  ['Card Surface', '--card'],
  ['Background', '--bg'],
  ['Viền', '--line'],
]

export function DesignView() {
  return (
    <section className="stack" style={{ gap: 16 }}>
      <div>
        <h1>Design System – Hospital Finder</h1>
        <p className="sub" style={{ marginBottom: 0 }}>
          Hệ thống token & thành phần trích xuất từ giao diện gốc, tối ưu chuẩn chạm ≥44px và chống iOS auto-zoom.
        </p>
      </div>

      <div className="card">
        <h2>Bảng màu (Tokens thích ứng Sáng / Tối)</h2>
        <div className="grid4">
          {SWATCHES.map(([label, cssVar]) => (
            <div key={cssVar} className="row" style={{ border: '1px solid var(--line2)', padding: 10, borderRadius: 8 }}>
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: `var(${cssVar})`,
                  border: '1px solid var(--line)',
                  flex: 'none',
                }}
              />
              <div>
                <b style={{ display: 'block', fontSize: 13 }}>{label}</b>
                <code className="meta">{cssVar}</code>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid2">
        <div className="card stack">
          <h2>Nút bấm (Buttons) & Chips</h2>
          <div className="row">
            <button className="btn p">Chính (Primary)</button>
            <button className="btn">Thứ cấp</button>
            <button className="btn on">Đang bật</button>
            <button className="btn s">Nhỏ (36px)</button>
            <button className="btn ghost">Ghost</button>
          </div>
          <div className="chip-row">
            <span className="chip intent">Chuyên khoa: Ung thư</span>
            <button className="chip on">● Đang mở cửa</button>
            <button className="chip">Công lập</button>
          </div>
        </div>

        <div className="card stack">
          <h2>Nhãn trạng thái (Badges)</h2>
          <div className="badges">
            <span className="badge expert">★ Đầu ngành</span>
            <span className="badge tc">★ Tuyến cuối</span>
            <span className="badge own-P">Công lập</span>
            <span className="badge own-T">Tư nhân</span>
            <span className="badge new">Nhận đăng ký mới</span>
            <span className="badge renew">Chỉ gia hạn thẻ cũ</span>
            <span className="badge warn">Khám theo giấy chuyển tuyến</span>
            <span className="badge lv">Cấp cơ bản</span>
          </div>
          <div className="alert info">Thông báo hướng dẫn chuyển tuyến / trạng thái hệ thống.</div>
          <div className="alert">Cảnh báo điều kiện đăng ký hoặc lưu ý y tế.</div>
        </div>
      </div>
    </section>
  )
}
