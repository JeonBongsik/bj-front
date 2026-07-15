// created_at → 화면에 띄울 날짜 문자열
//
// 백엔드가 주는 형식은 "2026-07-14T15:30:00"이다 (snake_case, 타임존 없음).
//
// 🔴 new Date()로 파싱하지 말 것.
// 이 문자열에는 타임존 표기가 없어서 JS가 "로컬 시간"으로 해석한다.
// 즉 같은 데이터가 사용자의 OS 시간대에 따라 다른 날짜로 보일 수 있다.
// 우리는 날짜만 필요하므로 문자열을 그대로 자르는 편이 정확하고 싸다.
// (날짜 라이브러리 추가는 프로젝트 규칙 위반이다.)

/**
 * created_at을 "2026.07.14" 형태로 바꾼다.
 * 형식이 예상과 다르면 빈 문자열을 반환한다 — 화면에 깨진 날짜를 띄우느니 감춘다.
 * @param {unknown} createdAt 백엔드의 created_at ("2026-07-14T15:30:00")
 * @returns {string} "2026.07.14" 또는 ''
 */
export function formatDate(createdAt) {
  if (typeof createdAt !== 'string') return ''

  // "2026-07-14T15:30:00" → "2026-07-14"
  const datePart = createdAt.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return ''

  return datePart.replace(/-/g, '.')
}
