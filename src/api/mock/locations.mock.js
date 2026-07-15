import { getCategoryByName } from '../../constants/categories'
import locationsData from './locations.data.json'
import { sleep } from './delay'

// 장소 목록 목업
// locations.data.json은 원본 TourAPI JSON에서 카테고리당 선두 100건을 뽑아
// 백엔드가 실제로 내려주는 필드만 남긴 것이다. (contentTypeId를 키로 갖는다)

/**
 * 카테고리별 장소 목록을 반환한다. fetchLocations()와 동일한 계약을 지킨다.
 * @param {string} category 한글 카테고리명 ('관광지' 등)
 * @returns {Promise<Array>} 장소 배열. 지원하지 않는 카테고리면 빈 배열
 */
export async function mockFetchLocations(category) {
  await sleep()

  // 화면은 category(한글)로 요청하지만 데이터는 contentTypeId로 키잉돼 있다.
  const matched = getCategoryByName(category)
  if (!matched) return []

  // 호출자가 목업 원본 배열을 직접 수정하는 사고를 막기 위해 복사본을 준다.
  return (locationsData[matched.contentTypeId] ?? []).map((item) => ({ ...item }))
}
