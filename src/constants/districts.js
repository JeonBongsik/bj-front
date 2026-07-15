// 서울 자치구 25개 — 홈 카토그램과 게시판 지역 필터의 단일 출처
//
// 카토그램이 6열 그리드에 25개 타일을 깔고, 타일 클릭 시 /posts?district=강남구로 보낸다.
// 그 쿼리를 게시판이 받아 필터하므로, 여기 문자열이 곧 두 화면 사이의 계약이다.

export const DISTRICTS = [
  '강남구',
  '강동구',
  '강북구',
  '강서구',
  '관악구',
  '광진구',
  '구로구',
  '금천구',
  '노원구',
  '도봉구',
  '동대문구',
  '동작구',
  '마포구',
  '서대문구',
  '서초구',
  '성동구',
  '성북구',
  '송파구',
  '양천구',
  '영등포구',
  '용산구',
  '은평구',
  '종로구',
  '중구',
  '중랑구',
]

// 빠른 조회용. DISTRICTS.includes()는 O(n)이고 카토그램이 게시글 수백 건을 집계한다.
const DISTRICT_SET = new Set(DISTRICTS)

/**
 * 값이 서울 자치구 이름인지 확인한다.
 * 라우트 쿼리(?district=)는 사용자가 손으로 고칠 수 있으므로 반드시 검증해서 쓴다.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isDistrict(value) {
  return typeof value === 'string' && DISTRICT_SET.has(value)
}

/**
 * 주소 문자열에서 자치구를 뽑아낸다.
 *
 * 🔴 addr1이 빈 문자열인 레코드가 흔하고(여행코스는 51건 전부), 형식도 보장되지 않는다.
 * 못 찾으면 null을 준다 — 호출하는 쪽이 "구를 모르는 장소"를 정상 입력으로 다뤄야 한다.
 *
 * "서울특별시 종로구 사직로 161" → "종로구"
 * @param {unknown} addr1 장소의 addr1
 * @returns {string|null} 자치구 이름. 못 찾으면 null
 */
export function parseDistrict(addr1) {
  if (typeof addr1 !== 'string' || !addr1) return null

  // 앞에서부터 훑지 않고 목록과 대조한다. "서울특별시 중구"에서 단순히 '구'로 끝나는
  // 토큰을 찾으면 되지만, 주소에 '구'가 들어간 지명(예: 구로디지털단지)이 섞이면
  // 엉뚱한 값을 집는다. 25개는 작으므로 정확히 아는 이름만 인정한다.
  return DISTRICTS.find((district) => addr1.includes(district)) ?? null
}
