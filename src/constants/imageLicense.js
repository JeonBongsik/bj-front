// 이미지 저작권 구분(cpyrhtDivCd) → 화면 표시 문구
//
// 왜 필요한가: 제출 산출물인 기능 명세서가 데이터 출처·라이선스 목록을 요구한다.
// 화면에 출처를 표기하는 것이 그 근거가 된다.
//
// 실측(목업 651건): Type1 94건 / Type3 504건 / "" 53건.
// 빈 문자열 53건은 정확히 firstimage가 빈 레코드와 일치한다 —
// 이미지가 없으면 저작권 코드도 없다. 불일치 레코드는 0건이다.
// 따라서 이 문구는 이미지가 있을 때만 띄우면 된다.

const LABELS = {
  Type1: '출처표시',
  Type3: '출처표시 · 변경금지',
}

/**
 * cpyrhtDivCd를 화면에 띄울 문구로 바꾼다.
 * 모르는 코드거나 빈 값이면 빈 문자열 — 근거 없는 라이선스 문구를 지어내지 않는다.
 * @param {unknown} code cpyrhtDivCd ("Type1" | "Type3" | "")
 * @returns {string} 표시 문구 또는 ''
 */
export function getImageLicenseLabel(code) {
  if (typeof code !== 'string') return ''
  return LABELS[code] ?? ''
}
