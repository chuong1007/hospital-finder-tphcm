import { describe, expect, it } from 'vitest'
import { estimate, householdPremiums, nextRegWindow, TH_100, type CostInput } from './bhyt'
import { highlightParts, norm, normCode } from './text'
import { inRing, km } from './geo'

const base: CostInput = { rate: 80, place: 'D', kind: 'out', route: 'ok', cost: 1_000_000, extra: 0, fiveYears: false }

describe('text', () => {
  it('norm bỏ dấu, đ→d', () => {
    expect(norm('  Đại   Tràng, Thủ Đức ')).toBe('dai trang thu duc')
  })
  it('normCode', () => {
    expect(normCode('79048')).toBe('79-048')
    expect(normCode('79 048')).toBe('79-048')
    expect(normCode('abc')).toBeNull()
  })
  it('highlightParts khớp không dấu và giữ nguyên văn bản', () => {
    const parts = highlightParts('Bệnh viện Chợ Rẫy', 'cho ray')
    expect(parts.map((p) => p.text).join('')).toBe('Bệnh viện Chợ Rẫy')
    expect(parts.filter((p) => p.match).map((p) => p.text)).toEqual(['Chợ', 'Rẫy'])
  })
  it('highlightParts không chèn HTML', () => {
    const parts = highlightParts('<img onerror=x>', 'img')
    expect(parts.map((p) => p.text).join('')).toBe('<img onerror=x>')
  })
})

describe('estimate (logic BHYT chuyển từ prototype)', () => {
  it('đúng tuyến, chi phí lớn: theo mức hưởng trên thẻ', () => {
    const r = estimate({ ...base, cost: 10_000_000 })
    expect(r.fund).toBe(8_000_000)
    expect(r.you).toBe(2_000_000)
  })
  it('chi phí dưới 15% lương cơ sở: 100%', () => {
    const r = estimate({ ...base, cost: TH_100 - 1 })
    expect(r.fund).toBe(TH_100 - 1)
    expect(r.you).toBe(0)
  })
  it('tự đi khám cấp chuyên sâu trung ương cũ, ngoại trú: quỹ không chi trả', () => {
    expect(estimate({ ...base, route: 'self', place: 'S2', cost: 5_000_000 }).fund).toBe(0)
  })
  it('tự đi khám cấp cơ bản B2 ngoại trú: 50% của mức hưởng', () => {
    expect(estimate({ ...base, route: 'self', place: 'B2', cost: 5_000_000 }).fund).toBe(5_000_000 * 0.8 * 0.5)
  })
  it('cộng chi phí ngoài phạm vi vào phần tự trả', () => {
    expect(estimate({ ...base, cost: 10_000_000, extra: 500_000 }).you).toBe(2_500_000)
  })
  it('đủ 5 năm: 100%', () => {
    expect(estimate({ ...base, cost: 10_000_000, fiveYears: true }).you).toBe(0)
  })
})

describe('householdPremiums', () => {
  it('giảm dần theo thứ tự người', () => {
    const p = householdPremiums(6)
    expect(p.map((x) => x.rate)).toEqual([1, 0.7, 0.6, 0.5, 0.4, 0.4])
  })
})

describe('nextRegWindow', () => {
  it('trong 15 ngày đầu quý: đang mở', () => {
    const w = nextRegWindow(new Date(2026, 6, 10))
    expect(w.open).toBe(true)
    expect(w.days).toBe(5)
    expect(w.quarter).toBe(3)
  })
  it('ngoài đợt: đếm ngược đến đầu quý sau', () => {
    const w = nextRegWindow(new Date(2026, 6, 20))
    expect(w.open).toBe(false)
    expect(w.from.getMonth()).toBe(9)
  })
  it('cuối năm: sang quý 1 năm sau', () => {
    expect(nextRegWindow(new Date(2026, 11, 22)).from.getFullYear()).toBe(2027)
  })
})

describe('geo', () => {
  it('khoảng cách haversine hợp lý (Q1 ↔ Thủ Đức ≈ 12 km)', () => {
    const d = km([10.7769, 106.7009], [10.8494, 106.7537])
    expect(d).toBeGreaterThan(8)
    expect(d).toBeLessThan(14)
  })
  it('point-in-polygon', () => {
    const sq: [number, number][] = [[0, 0], [0, 2], [2, 2], [2, 0]]
    expect(inRing([1, 1], sq)).toBe(true)
    expect(inRing([3, 1], sq)).toBe(false)
  })
})
