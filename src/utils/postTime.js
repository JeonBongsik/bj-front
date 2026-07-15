// 게시글 시각 표시 — 목록의 상대 시간("5시간 전")과 상세의 절대 시각("2026.07.15 21:32")
//
// formatDate.js는 "2026.07.15"까지만 준다. 시안의 수다방 리스트 메타는
// "5시간 전 / 어제 / 3일 전"이고 상세 메타는 분 단위 절대 시각이라 둘 다 여기서 만든다.
//
// 🔴 파싱은 직접 하지 않고 formatDate.js의 parseCreatedAt에 맡긴다.
// created_at이 타임존 없는 UTC라는 사실을 아는 곳을 한 군데로 묶기 위해서다.
// 여기서 따로 파싱하면 두 파일의 해석이 갈라질 수 있고, 그 어긋남은 9시간짜리라
// 화면을 봐도 "왜 시간이 이상하지" 정도로만 보여 원인을 찾기 어렵다.
// 아래 시:분·날짜 계산이 전부 로컬 게터인 이유도 같다 — parseCreatedAt이 UTC로
// 읽어준 절대 시각을, 보는 사람의 시간대로 옮겨서 표시한다.

import { formatDate, parseCreatedAt } from './formatDate'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// 이 일수를 넘으면 상대 시간 대신 절대 날짜를 쓴다.
// "23일 전"은 사람이 못 세는 숫자다. 그쯤 되면 날짜가 더 친절하다.
const RELATIVE_LIMIT_DAYS = 7

const pad = (n) => String(n).padStart(2, '0')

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
 * @returns {string} "방금" | "3분 전" | "5시간 전" | "어제" | "3일 전" | "2026.07.15" | ''
 */
export function formatRelativeTime(createdAt, now = new Date()) {
  const date = parseCreatedAt(createdAt)
  if (!date) return ''

  // 둘 다 절대 시각이므로 시간대와 무관하게 이 뺄셈은 옳다.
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
 * @returns {string} "2026.07.15 21:32" 또는 ''
 */
export function formatDateTime(createdAt) {
  const date = parseCreatedAt(createdAt)
  if (!date) return ''

  // 🔴 시:분을 문자열에서 꺼내면 UTC 시각이 그대로 찍힌다. 로컬 게터로 변환해서 쓴다.
  return `${formatDate(createdAt)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
