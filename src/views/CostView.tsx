import { useEffect, useState } from 'react'
import { PLACE_BY_ID } from '../data/places'
import {
  BASE_SALARY,
  estimate,
  fmtVnd,
  householdPremiums,
  PLACE_LABEL,
  type PlaceKind,
} from '../lib/bhyt'
import { LEVEL_LABEL, OWNERSHIP_LABEL } from '../lib/labels'
import { useRoute } from '../router'

const EXAM_PRICES: [string, number][] = [
  ['Bệnh viện hạng đặc biệt, hạng I', 50_600],
  ['Bệnh viện hạng II', 45_000],
  ['Bệnh viện hạng III, trung tâm y tế', 39_800],
  ['Trạm y tế, cơ sở chưa phân hạng', 36_500],
]

export function CostView() {
  const { params } = useRoute()
  const placeId = params.get('place')
  const facility = placeId ? PLACE_BY_ID[placeId] : undefined

  const [rate, setRate] = useState(80)
  const [route, setRoute] = useState<'ok' | 'self'>('ok')
  const [place, setPlace] = useState<PlaceKind>('D')
  const [kind, setKind] = useState<'out' | 'in'>('out')
  const [cost, setCost] = useState(1_000_000)
  const [extra, setExtra] = useState(0)
  const [fiveYears, setFiveYears] = useState(false)
  const [members, setMembers] = useState(4)

  useEffect(() => {
    if (!facility) return
    if (!facility.inBhytList) {
      setPlace('S1')
    } else if (facility.level === 'D') {
      setPlace('D')
    } else if (facility.level === 'S') {
      setPlace('S1')
    } else {
      setPlace('B1')
    }
  }, [facility])

  const res = estimate({ rate, place, kind, route, cost, extra, fiveYears })
  const hh = householdPremiums(members)
  const hhTotal = hh.reduce((s, x) => s + x.yearly, 0)

  return (
    <section className="stack" style={{ gap: 16 }}>
      <div>
        <h1>Chi phí và mức đóng BHYT</h1>
        <p className="sub" style={{ marginBottom: 0 }}>
          Số liệu tham khảo áp dụng từ 01/07/2026 (lương cơ sở {fmtVnd(BASE_SALARY)}). Kết quả chỉ để ước tính.
        </p>
      </div>

      <div className="grid2">
        <form className="card stack" onSubmit={(e) => e.preventDefault()}>
          <h2 style={{ marginBottom: 0 }}>Công cụ tính tiền khám chữa bệnh</h2>
          {facility && (
            <div className="alert info">
              Đang gắn với: <b>{facility.name}</b> · {OWNERSHIP_LABEL[facility.ownership]}
              {facility.level ? ` · cấp ${LEVEL_LABEL[facility.level].toLowerCase()}` : ' · bệnh viện chuyên khoa'}.
              {facility.ownership === 'T' &&
                ' Cơ sở tư nhân có thể thu thêm phần chênh lệch dịch vụ ngoài biểu giá BHYT.'}
            </div>
          )}

          <div>
            <label htmlFor="c-rate">Mức hưởng ghi trên thẻ BHYT</label>
            <select id="c-rate" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
              <option value={80}>80% (đa số: người lao động, hộ gia đình, học sinh…)</option>
              <option value={95}>95% (hưu trí, hộ cận nghèo…)</option>
              <option value={100}>100% (trẻ dưới 6 tuổi, người có công, hộ nghèo…)</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-route">Trường hợp đi khám</label>
            <select id="c-route" value={route} onChange={(e) => setRoute(e.target.value as 'ok' | 'self')}>
              <option value="ok">Đúng nơi đăng ký / có giấy chuyển tuyến / cấp cứu</option>
              <option value="self">Tự đi khám không đúng nơi đăng ký</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-place">Cấp chuyên môn nơi đến khám</label>
            <select id="c-place" value={place} onChange={(e) => setPlace(e.target.value as PlaceKind)}>
              {Object.entries(PLACE_LABEL).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="c-kind">Hình thức điều trị</label>
            <select id="c-kind" value={kind} onChange={(e) => setKind(e.target.value as 'out' | 'in')}>
              <option value="out">Khám ngoại trú</option>
              <option value="in">Điều trị nội trú</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-cost">Chi phí trong phạm vi BHYT (đồng)</label>
            <input
              id="c-cost"
              className="inp"
              type="number"
              min={0}
              step={10000}
              value={cost}
              onChange={(e) => setCost(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>

          <div>
            <label htmlFor="c-extra">Chi phí ngoài phạm vi / khám dịch vụ theo yêu cầu (đồng)</label>
            <input
              id="c-extra"
              className="inp"
              type="number"
              min={0}
              step={10000}
              value={extra}
              onChange={(e) => setExtra(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>

          <label className="check">
            <input type="checkbox" checked={fiveYears} onChange={(e) => setFiveYears(e.target.checked)} />
            <span>
              Đủ 5 năm liên tục và số tiền cùng chi trả trong năm đã vượt {fmtVnd(BASE_SALARY * 6)}
            </span>
          </label>
        </form>

        <div className="card stack" style={{ alignContent: 'start' }}>
          <h2 style={{ marginBottom: 0 }}>Kết quả ước tính</h2>
          <div aria-live="polite">
            <div className="money">
              <span>Quỹ BHYT thanh toán</span>
              <b style={{ color: 'var(--ok-t)' }}>{fmtVnd(res.fund)}</b>
            </div>
            <div className="money">
              <span>Phần bạn tự chi trả</span>
              <b>{fmtVnd(res.you)}</b>
            </div>
            <p className="meta" style={{ marginTop: 12 }}>
              {res.why}
            </p>
          </div>
          <div className="note">
            Chưa tính trần thanh toán riêng của một số thuốc/vật tư y tế đặc thù hoặc danh mục bệnh hiểm nghèo được
            thông tuyến lên cấp chuyên sâu hưởng 100% mức hưởng. Vui lòng hỏi quầy BHYT của bệnh viện trước khi điều
            trị.
          </div>
        </div>
      </div>

      <div className="card tbl">
        <div style={{ padding: '18px 20px 8px' }}>
          <h2 style={{ marginBottom: 4 }}>Biểu giá lượt khám BHYT tại cơ sở công lập TP.HCM</h2>
          <p className="meta">
            Theo Nghị quyết 399/NQ-HĐND (chỉ tiền công khám, chưa gồm thuốc, xét nghiệm, chẩn đoán hình ảnh).
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Hạng cơ sở công lập</th>
              <th>Giá 1 lượt khám</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {EXAM_PRICES.map(([name, val]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{fmtVnd(val)}</td>
                <td>
                  <button
                    type="button"
                    className="btn s"
                    onClick={() => {
                      setCost(val)
                      scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                  >
                    Đưa vào ô tính
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid2">
        <div className="card stack">
          <h2 style={{ marginBottom: 0 }}>Mức đóng BHYT hộ gia đình</h2>
          <div>
            <label htmlFor="c-mem">Số người trong hộ cùng tham gia (1 – 12)</label>
            <input
              id="c-mem"
              className="inp"
              type="number"
              min={1}
              max={12}
              value={members}
              onChange={(e) => setMembers(Math.min(12, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
            />
          </div>
          <div>
            {hh.map((row, idx) => (
              <div key={idx} className="money">
                <span>
                  Người thứ {idx + 1} ({Math.round(row.rate * 100)}%)
                </span>
                <span>{fmtVnd(row.yearly)}/năm</span>
              </div>
            ))}
            <div className="money">
              <b>Tổng cả hộ ({members} người)</b>
              <b>{fmtVnd(hhTotal)}/năm</b>
            </div>
          </div>
        </div>

        <div className="card stack" style={{ alignContent: 'start' }}>
          <h2 style={{ marginBottom: 0 }}>Nhóm đối tượng khác</h2>
          <div className="money">
            <span>Học sinh, sinh viên (ngân sách hỗ trợ tối thiểu 50%)</span>
            <span style={{ whiteSpace: 'nowrap' }}>{fmtVnd(BASE_SALARY * 0.045 * 12 * 0.5)}/năm</span>
          </div>
          <div className="money">
            <span>Người lao động hưởng lương hợp đồng</span>
            <span>4,5% lương (NLĐ 1,5% · Đơn vị 3%)</span>
          </div>
          <p className="meta">
            Lưu ý: Nếu có nghị định điều chỉnh mức lương cơ sở mới trong năm 2027, mức đóng và ngưỡng 15% sẽ thay đổi
            tương ứng.
          </p>
        </div>
      </div>
    </section>
  )
}
