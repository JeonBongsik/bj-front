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

// 서울시 5대 권역 — 자치구를 묶는 상위 분류
//
// 뱃지 색의 근거다. 25개 구에 각각 색을 주면 서로 구분되는 색상을 25개나 찾아야 하고,
// 목록에 늘어놓으면 무지개처럼 산만해진다. 권역으로 묶으면 5색이면 되고 색이 의미를
// 갖는다 — 강남·서초·송파가 같은 계열로 보이는 게 사람들이 서울을 인지하는 방식이다.
//
// 🔴 임의 분류가 아니라 서울시 생활권계획의 공식 5대 권역이다. 마음대로 재편하지 말 것.
// 🔴 districts의 합집합은 위 DISTRICTS와 정확히 일치해야 한다(25개). 빠뜨린 구는
// 에러 없이 조용히 회색 뱃지가 되므로 알아채기 어렵다.
export const DISTRICT_ZONES = [
  { value: '도심권', tone: 'red', districts: ['종로구', '중구', '용산구'] },
  {
    value: '동북권',
    tone: 'green',
    districts: ['성동구', '광진구', '동대문구', '중랑구', '성북구', '강북구', '도봉구', '노원구'],
  },
  { value: '서북권', tone: 'purple', districts: ['은평구', '서대문구', '마포구'] },
  {
    value: '서남권',
    tone: 'orange',
    districts: ['양천구', '강서구', '구로구', '금천구', '영등포구', '동작구', '관악구'],
  },
  { value: '동남권', tone: 'blue', districts: ['서초구', '강남구', '송파구', '강동구'] },
]

// 구 → 권역 역인덱스. 목록 한 화면이 뱃지를 수십 개 그리므로 매번 5개 권역을 훑지 않는다.
const ZONE_BY_DISTRICT = new Map(
  DISTRICT_ZONES.flatMap((zone) => zone.districts.map((district) => [district, zone])),
)

/**
 * 자치구가 속한 권역을 찾는다.
 * @param {unknown} district 자치구 이름
 * @returns {{ value: string, tone: string, districts: string[] } | undefined} 못 찾으면 undefined
 */
export function getDistrictZone(district) {
  return ZONE_BY_DISTRICT.get(district)
}

/**
 * 자치구에 대응하는 뱃지 색 이름을 준다. BaseBadge의 tone prop에 그대로 넘긴다.
 * 모르는 구는 중립 회색으로 떨어뜨린다 — 백엔드가 서울 밖 지역을 주더라도
 * 뱃지가 색을 잃을 뿐 화면이 깨지지 않는다.
 * @param {unknown} district 자치구 이름
 * @returns {string} BaseBadge tone ('red' | 'green' | 'purple' | 'orange' | 'blue' | 'gray')
 */
export function getDistrictTone(district) {
  return ZONE_BY_DISTRICT.get(district)?.tone ?? 'gray'
}
