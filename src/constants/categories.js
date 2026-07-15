// 카테고리 매핑 (7종)
// 라우트 파라미터(contentTypeId)를 API 요청값(한글 category)으로 변환하기 위한 단일 출처.
// 라우트에 한글 대신 contentTypeId를 쓰는 이유는 URL 인코딩 문제를 피하기 위함.
// ⚠️ 음식점(39)/맛집 데이터는 원본 JSON에 없으므로 7종만 사용한다.
//
// 🔴 category와 label을 구분한다.
//   - category: 백엔드에 그대로 보내는 값. 원본 데이터의 contentType과 일치해야 한다.
//   - label   : 화면에 보여줄 이름. 표시용이므로 자유롭게 다듬어도 된다.
// 15번의 원본 contentType은 '축제공연행사'다. 여기를 '축제·행사'로 보내면
// 백엔드가 매칭에 실패해 15번만 빈 배열이 돌아온다.
export const CATEGORIES = [
  { contentTypeId: '12', category: '관광지', label: '관광지' },
  { contentTypeId: '14', category: '문화시설', label: '문화시설' },
  { contentTypeId: '15', category: '축제공연행사', label: '축제·행사' },
  { contentTypeId: '25', category: '여행코스', label: '여행코스' },
  { contentTypeId: '28', category: '레포츠', label: '레포츠' },
  { contentTypeId: '32', category: '숙박', label: '숙박' },
  { contentTypeId: '38', category: '쇼핑', label: '쇼핑' },
]

/**
 * contentTypeId로 카테고리를 찾는다.
 * 라우트 파라미터는 항상 문자열이므로 문자열로 비교한다.
 * @param {string} contentTypeId 라우트 파라미터 값
 * @returns {{ contentTypeId: string, category: string, label: string } | undefined} 못 찾으면 undefined
 */
export function getCategoryByContentTypeId(contentTypeId) {
  return CATEGORIES.find((item) => item.contentTypeId === String(contentTypeId))
}

/**
 * API 요청값(한글 category)으로 카테고리를 찾는다.
 * 목업이 category → contentTypeId로 역변환할 때 사용한다.
 * @param {string} category 한글 카테고리명
 * @returns {{ contentTypeId: string, category: string, label: string } | undefined} 못 찾으면 undefined
 */
export function getCategoryByName(category) {
  return CATEGORIES.find((item) => item.category === category)
}
