// 장소 레코드 → 한 줄 주소
//
// 🔴 카드·모달·검색이 반드시 이 함수를 함께 써야 한다.
// 5단계에 실제로 있었던 버그: 카드는 addr1+addr2를 합쳐 보여주는데
// 검색 필터는 addr1만 봐서, 카드에 보이는 주소로 검색하면 189건이 안 잡혔다
// (예: 관광지에서 '(인사동)' 검색 → 승동교회가 안 나옴).
// 표시와 검색이 같은 함수를 쓰면 그 불일치가 구조적으로 불가능해진다.

/**
 * addr1과 addr2를 공백 하나로 합친다.
 * 둘 다 빈 문자열이면 빈 문자열이 되어, 호출부의 v-if가 주소 줄을 통째로 감춘다.
 * (여행코스 51건은 addr1이 전부 빈 문자열이다 — 주소 없는 장소가 정상이다.)
 * @param {object} place /api/locations 레코드
 * @returns {string} "서울특별시 종로구 ... (인사동)" 또는 ''
 */
export function formatAddress(place) {
  return [place?.addr1, place?.addr2].filter(Boolean).join(' ').trim()
}
