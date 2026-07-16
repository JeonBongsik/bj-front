// 카테고리 매핑 (7종)
// 라우트 파라미터(contentTypeId)를 API 요청값(한글 category)으로 변환하기 위한 단일 출처.
// 라우트에 한글 대신 contentTypeId를 쓰는 이유는 URL 인코딩 문제를 피하기 위함.
// ⚠️ 음식점(39)/맛집 데이터는 원본 JSON에 없으므로 7종만 사용한다.
//
// 🔴 category와 label과 desc를 구분한다.
//   - category: 백엔드에 그대로 보내는 값. 원본 데이터의 contentType과 일치해야 한다.
//   - label   : 화면에 보여줄 이름. 표시용이므로 자유롭게 다듬어도 된다.
//   - desc    : 목록 화면(PlaceListView)의 제목 아래 설명. 표시용.
// 15번의 원본 contentType은 '축제공연행사'다. 여기를 '축제·행사'로 보내면
// 백엔드가 매칭에 실패해 15번만 빈 배열이 돌아온다.
//
// 🔴 desc가 하는 일은 하나다: label이 못 하는 "그래서 뭐가 들어 있는데?"에 답한다.
// 규칙 셋 —
//   1. 실측 근거가 있어야 한다. 데이터에 없는 걸 쓰면 화면이 거짓말을 한다.
//   2. 많은 순서로 나열한다.
//   3. 0건이거나 극소수인 건 쓰지 않는다.
//
// 아래 문구는 목업 651건의 제목을 실제로 세어 보고 쓴 것이다(카테고리당 상위 100건).
// 초안에서 폐기된 것들 — 왜 폐기됐는지가 규칙 1의 근거다:
//   '고궁·공원·전망 명소'      → 관광지 100건 중 '궁'이 4건뿐. 첫머리에 둘 수 없다.
//   '호텔·게스트하우스·한옥'    → 숙박에 '한옥' 0건 (호텔 61, 게스트하우스 2).
//   '시장·백화점·상점가'       → 쇼핑에 '상가' 0건.
//   '걷기 코스'               → 여행코스에 시티투어 버스·드라이브 코스가 섞여 있다.
//
// 관광지와 레포츠는 실제로 겹친다(둘 다 제목에 '길'이 많다: 15건 / 34건).
// 그래서 desc로 구분을 만든다 — 관광지는 '보는 곳', 레포츠는 '하는 곳'이다.
//
// 여행코스만 나열이 아니라 설명인 이유: addr1이 51건 전부 빈 문자열이라 카드에 주소가
// 안 나온다(좌표는 51건 다 멀쩡해서 지도는 그려진다). 이게 이 카테고리의 성격이므로
// 사용자가 고장으로 오해하기 전에 미리 말한다.
export const CATEGORIES = [
  { contentTypeId: '12', category: '관광지', label: '관광지', desc: '공원·산·도심 명소' },
  {
    contentTypeId: '14',
    category: '문화시설',
    label: '문화시설',
    desc: '박물관·미술관·갤러리·공연장',
  },
  {
    contentTypeId: '15',
    category: '축제공연행사',
    label: '축제·행사',
    desc: '축제·페스티벌·전시·투어',
  },
  {
    contentTypeId: '25',
    category: '여행코스',
    label: '여행코스',
    desc: '주소 대신 지도로 보는 추천 코스',
  },
  { contentTypeId: '28', category: '레포츠', label: '레포츠', desc: '둘레길·물놀이·체육시설' },
  { contentTypeId: '32', category: '숙박', label: '숙박', desc: '호텔·레지던스·게스트하우스' },
  { contentTypeId: '38', category: '쇼핑', label: '쇼핑', desc: '전통시장·쇼핑몰·동네 상점' },
]

/**
 * contentTypeId로 카테고리를 찾는다.
 * 라우트 파라미터는 항상 문자열이므로 문자열로 비교한다.
 * @param {string} contentTypeId 라우트 파라미터 값
 * @returns {{ contentTypeId: string, category: string, label: string, desc: string } | undefined} 못 찾으면 undefined
 */
export function getCategoryByContentTypeId(contentTypeId) {
  return CATEGORIES.find((item) => item.contentTypeId === String(contentTypeId))
}

/**
 * API 요청값(한글 category)으로 카테고리를 찾는다.
 * 목업이 category → contentTypeId로 역변환할 때 사용한다.
 * @param {string} category 한글 카테고리명
 * @returns {{ contentTypeId: string, category: string, label: string, desc: string } | undefined} 못 찾으면 undefined
 */
export function getCategoryByName(category) {
  return CATEGORIES.find((item) => item.category === category)
}
