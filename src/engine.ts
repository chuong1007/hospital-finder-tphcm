import { createEngine } from './lib/search'
import { PLACES, WARDS, placePoint } from './data/places'

/** Bộ máy tìm kiếm dùng chung (dựng một lần khi tải app, chạy hoàn toàn trên máy người dùng). */
export const engine = createEngine(PLACES, WARDS, placePoint)
