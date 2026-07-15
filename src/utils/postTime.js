// 게시글 시각 표시 — 목록의 상대 시간("5시간 전")과 상세의 절대 시각("2026.07.14 21:32")
//
// formatDate.js는 "2026.07.14"까지만 준다. 시안의 수다방 리스트 메타는
// "5시간 전 / 어제 / 3일 전"이고 상세 메타는 분 단위 절대 시각이라 둘 다 여기서 만든다.
//
// 🔴 formatDate.js가 "new Date()로 파싱하지 말 것"이라고 경고하는 이유는,
// created_at("2026-07-14T15:30:00")에 타임존 표기가 없어서 날짜만 뽑을 때 로컬 해석이
// 날짜를 하루 밀 수 있기 때문이다. 그런데 상대 시간은 "지금"과 빼야 해서 Date가 꼭 필요하다.
// 그래서 문자열을 정규식으로 뜯어 new Date(y, m-1, d, h, mi, s)로 조립한다 —
// 이 생성자는 인자를 로컬 시간으로 해석하므로, 타임존 없는 문자열을 로컬 시각으로 읽겠다는
// 의도가 코드에 그대로 드러난다. Date.parse가 문자열 형식에 따라 UTC로도 로컬로도 해석하는
// 것과 달리 여기엔 모호함이 없다.
//
// 목업의 created_at이 로컬 시간으로 만들어지고(posts.mock.js의 formatCreatedAt) 백엔드도
// 한국 시간을 내려주므로, 한국에서 보는 한 이 해석이 맞다.

import { formatDate } from './formatDate'

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// 이 일수를 넘으면 상대 시간 대신 절대 날짜를 쓴다.
// "23일 전"은 사람이 못 세는 숫자다. 그쯤 되면 날짜가 더 친절하다.
const RELATIVE_LIMIT_DAYS = 7

/**
 * created_at을 로컬 시각의 Date로 바꾼다.
 * @param {unknown} createdAt "2026-07-14T15:30:00"
 * @returns {Date|null} 형식이 다르면 null
 */
function parseLocal(createdAt) {
  if (typeof createdAt !== 'string') return null

  const match = PATTERN.exec(createdAt)
  if (!match) return null

  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6]),
  )

  return Number.isNaN(date.getTime()) ? null : date
}

/** 그 날의 자정(로컬)을 ms로 준다. */
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/**
 * 달력상 며칠 차이인지 센다. 24시간 단위가 아니라 날짜 경계 기준이다.
 * 자정끼리 뺀 뒤 반올림하는 이유: 서머타임이 있는 지역에서 하루가 23·25시간이 되어도
 * 하루가 밀리지 않게 하려는 것이다(한국은 해당 없지만 브라우저 시간대는 사용자가 정한다).
 */
function calendarDaysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY)
}

/**
 * 목록 메타에 쓸 상대 시간을 만든다. 일주일이 넘으면 절대 날짜로 떨어진다.
 * 형식이 깨졌으면 빈 문자열을 준다 — 깨진 시각을 띄우느니 자리를 비운다.
 *
 * @param {unknown} createdAt 백엔드의 created_at
 * @param {Date} [now] 기준 시각. 테스트에서 고정하려고 열어 둔다.
 * @returns {string} "방금" | "3분 전" | "5시간 전" | "어제" | "3일 전" | "2026.07.14" | ''
 */
export function formatRelativeTime(createdAt, now = new Date()) {
  const date = parseLocal(createdAt)
  if (!date) return ''

  const diff = now.getTime() - date.getTime()

  // 🔴 미래 시각이 올 수 있다(클라이언트 시계가 느리거나, 서버와 시간대가 어긋나거나).
  // 음수를 그대로 나누면 "-1시간 전" 같은 게 뜬다. 방금으로 뭉갠다.
  if (diff < MINUTE) return '방금'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`

  // 🔴 "어제"는 24시간 전이 아니라 달력상 하루 전이다.
  // diff만으로 세면 오늘 0시 10분에 쓴 글이 "23시간 전"으로 나오는데, 사용자는 그걸
  // 오늘 쓴 글로 읽는다. 24시간을 넘긴 뒤로는 날짜 경계로 센다.
  const days = calendarDaysBetween(date, now)
  if (days <= 1) return '어제'
  if (days < RELATIVE_LIMIT_DAYS) return `${days}일 전`

  return formatDate(createdAt)
}

/**
 * 상세 메타에 쓸 절대 시각을 만든다.
 * @param {unknown} createdAt 백엔드의 created_at
 * @returns {string} "2026.07.14 21:32" 또는 ''
 */
export function formatDateTime(createdAt) {
  const datePart = formatDate(createdAt)
  if (!datePart) return ''

  // 날짜는 멀쩡한데 시:분이 안 잡히는 형식이라면 날짜만이라도 보여준다.
  const match = PATTERN.exec(createdAt)
  if (!match) return datePart

  return `${datePart} ${match[4]}:${match[5]}`
}
