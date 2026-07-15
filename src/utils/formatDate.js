// created_at 파싱 + 날짜 문자열 만들기
//
// 백엔드가 주는 형식은 "2026-07-15T12:32:44.123456"이다 (snake_case, 타임존 표기 없음).
//
// 🔴 이 문자열은 한국 시간이 아니라 UTC다.
// 백엔드가 datetime.utcnow()로 저장하는데(main.py의 Post.created_at), utcnow()는
// "타임존 정보가 빠진 UTC"를 만든다. 표기가 없다고 로컬 시간인 게 아니다.
// 그냥 new Date("...")로 파싱하거나 문자열을 잘라 쓰면 UTC를 KST로 오해해서
// 21:32에 쓴 글이 12:32로, 목록에서는 "9시간 전"으로 표시된다.
//
// 🔴 앞 10자를 잘라 날짜로 쓰는 것도 안 된다.
// 07-15 06:00 KST = "2026-07-14T21:00" UTC라서 하루 전 날짜가 나온다.
//
// 그래서 파싱은 parseCreatedAt 하나로 모으고(= UTC로 읽겠다는 선언),
// 표시할 때는 Date의 로컬 게터(getFullYear 등)를 써서 보는 사람의 시간대로 변환한다.
// (날짜 라이브러리 추가는 프로젝트 규칙 위반이라 직접 조립한다.)

// 마이크로초(.123456)는 접두 매칭이라 자동으로 무시된다.
const PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/

const pad = (n) => String(n).padStart(2, '0')

/**
 * created_at(타임존 없는 UTC 문자열)을 Date로 바꾼다.
 *
 * Date.UTC로 조립하는 이유: "이 문자열은 UTC다"라는 해석이 코드에 그대로 드러난다.
 * new Date(문자열)은 형식에 따라 UTC로도 로컬로도 해석해 모호하다.
 *
 * @param {unknown} createdAt "2026-07-15T12:32:44" 또는 "...T12:32:44.123456"
 * @returns {Date|null} 형식이 다르면 null
 */
export function parseCreatedAt(createdAt) {
  if (typeof createdAt !== 'string') return null

  const match = PATTERN.exec(createdAt)
  if (!match) return null

  const date = new Date(
    Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6]),
    ),
  )

  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * created_at을 보는 사람의 시간대 기준 "2026.07.15"로 바꾼다.
 * 형식이 예상과 다르면 빈 문자열을 반환한다 — 화면에 깨진 날짜를 띄우느니 감춘다.
 * @param {unknown} createdAt 백엔드의 created_at
 * @returns {string} "2026.07.15" 또는 ''
 */
export function formatDate(createdAt) {
  const date = parseCreatedAt(createdAt)
  if (!date) return ''

  // 🔴 로컬 게터다. UTC로 읽어들인 시각을 여기서 보는 사람의 시간대로 옮긴다.
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`
}
