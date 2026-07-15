// 커뮤니티(수다방) 주제 4종 — 사용자가 글을 쓸 때 고르는 축
//
// 🔴 constants/categories.js(공공데이터 contentType)와 절대 섞지 않는다.
// 시안 IA의 핵심이 "두 축 분리"다:
//   - categories.js : 공공데이터 장소의 종류. 읽기 전용. 백엔드에 category=로 보낸다.
//   - topics.js     : 커뮤니티 글의 주제. 사용자 작성. 수다방 세그먼트에서만 쓴다.
// '맛집'이 양쪽에 다 있지만 맥락(장소 vs 글)이 다른 별개의 값이다.
// 두 목록을 합치거나 서로 변환하려 들지 말 것.
//
// 🔴 이 값은 백엔드에 없다. posts 테이블에 topic 컬럼이 없으므로
// normalize.js가 만들어내는 화면 전용 파생값이다. POST/PUT body에 넣으면 안 된다.

export const TOPICS = [
  { value: '일상', label: '일상', badge: 'green' },
  { value: '질문', label: '질문', badge: 'gray' },
  { value: '맛집', label: '맛집', badge: 'orange' },
  { value: '꿀팁', label: '꿀팁', badge: 'orange' },
]

// 목록 세그먼트의 '전체'처럼 주제를 고르지 않은 상태를 나타내는 값.
// 빈 문자열을 쓰면 라우트 쿼리에서 "없음"과 구분이 안 되므로 명시적인 상수를 둔다.
export const ALL_TOPICS = 'all'

const TOPIC_MAP = new Map(TOPICS.map((topic) => [topic.value, topic]))

/**
 * 주제 값으로 주제 정의를 찾는다.
 * @param {unknown} value 주제 값 ('일상' 등)
 * @returns {{ value: string, label: string, badge: string } | undefined} 못 찾으면 undefined
 */
export function getTopic(value) {
  return TOPIC_MAP.get(value)
}

/**
 * 주제에 대응하는 뱃지 색 이름을 준다. BaseBadge의 tone prop에 그대로 넘긴다.
 * 모르는 주제는 중립 회색으로 떨어뜨린다 — 백엔드가 나중에 새 주제를 주더라도
 * 뱃지가 색을 잃을 뿐 화면이 깨지지 않는다.
 * @param {unknown} value 주제 값
 * @returns {string} BaseBadge tone ('green' | 'gray' | 'orange' | 'blue')
 */
export function getTopicBadgeTone(value) {
  return TOPIC_MAP.get(value)?.badge ?? 'gray'
}
