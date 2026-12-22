import { describe, expect, it } from 'vitest'
import { createEngine, parseQuery } from './search'
import { PLACES, WARDS, placePoint } from '../data/places'

const engine = createEngine(PLACES, WARDS, placePoint)
const names = (q: string, n = 5) => engine.search(q).items.slice(0, n).map((i) => i.place.name)

describe('parseQuery', () => {
  it('nhận chuyên khoa có dấu và không dấu', () => {
    expect(parseQuery('ung thư').specialty?.id).toBe('ung-thu')
    expect(parseQuery('ung thu').specialty?.id).toBe('ung-thu')
    expect(parseQuery('nha khoa').specialty?.id).toBe('rang-ham-mat')
    expect(parseQuery('đại tràng').specialty?.id).toBe('tieu-hoa')
  })
  it('phân biệt mắt/mật khi có dấu', () => {
    expect(parseQuery('mắt').specialty?.id).toBe('mat')
    expect(parseQuery('mật').specialty?.id).toBe('tieu-hoa')
  })
  it('nhận mã cơ sở nhiều dạng', () => {
    expect(parseQuery('79048').code).toBe('79-048')
    expect(parseQuery('79-048').code).toBe('79-048')
    expect(parseQuery('mã 79 048').code).toBeUndefined() // tách rời: không đoán
  })
  it('tách bộ lọc và vị trí', () => {
    const p = parseQuery('răng công lập gần tôi')
    expect(p.specialty?.id).toBe('rang-ham-mat')
    expect(p.filters.ownership).toBe('P')
    expect(p.near).toBe(true)
    expect(p.text).toBe('')
  })
  it('tuyến cuối → cấp chuyên sâu', () => {
    expect(parseQuery('tuyến cuối').filters.levels).toEqual(['S'])
  })
})

describe('xếp hạng theo chuyên khoa (giảm dần)', () => {
  it('ung thư: Ung Bướu rồi Chợ Rẫy đứng đầu', () => {
    const r = names('ung thư', 3)
    expect(r[0]).toBe('Bệnh viện Ung Bướu TP.HCM')
    expect(r[1]).toBe('Bệnh viện Chợ Rẫy')
  })
  it('răng: bệnh viện Răng Hàm Mặt đứng đầu', () => {
    expect(names('răng', 2).every((n) => n.includes('Răng Hàm Mặt'))).toBe(true)
  })
  it('phổi: Phạm Ngọc Thạch đứng đầu', () => {
    expect(names('phổi', 1)[0]).toBe('Bệnh viện Phạm Ngọc Thạch')
  })
  it('đại tràng / tiêu hóa: Chợ Rẫy đứng đầu', () => {
    expect(names('đại tràng', 1)[0]).toBe('Bệnh viện Chợ Rẫy')
    expect(names('tiêu hóa', 1)[0]).toBe('Bệnh viện Chợ Rẫy')
  })
  it('điểm giảm dần', () => {
    const items = engine.search('tim').items
    for (let i = 1; i < items.length; i++) {
      expect((items[i - 1].spec?.score ?? 0) >= (items[i].spec?.score ?? 0)).toBe(true)
    }
  })
  it('chuyên khoa + công lập: toàn bộ là công lập', () => {
    const items = engine.search('tim công lập').items
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.place.ownership === 'P')).toBe(true)
  })
})

describe('tìm theo tên / mã / tuyến', () => {
  it('mã cơ sở', () => {
    expect(names('79-048', 1)[0]).toBe('Bệnh viện Chợ Rẫy')
    expect(names('79048', 1)[0]).toBe('Bệnh viện Chợ Rẫy')
  })
  it('tên không dấu', () => {
    expect(names('cho ray', 1)[0]).toBe('Bệnh viện Chợ Rẫy')
  })
  it('tuyến cuối chỉ trả cấp chuyên sâu', () => {
    const items = engine.search('tuyến cuối').items
    expect(items.length).toBe(17)
    expect(items.every((i) => i.place.level === 'S')).toBe(true)
  })
  it('chịu lỗi gõ nhẹ', () => {
    expect(names('thong nhat', 1)[0]).toBe('Bệnh viện Thống Nhất')
  })
})

describe('gợi ý', () => {
  it('"ung th" gợi ý chuyên khoa và bệnh viện đầu ngành', () => {
    const g = engine.suggest('ung th')
    expect(g[0].title).toBe('Chuyên khoa')
    const places = g.find((x) => x.title.startsWith('Bệnh viện'))
    expect(places?.items[0].label).toBe('Bệnh viện Ung Bướu TP.HCM')
  })
})
