// 게시글 정규화 어댑터 — 실연동 방파제
//
// ★ 이번 설계의 핵심. 모든 게시글 응답이 통과하는 단일 지점이다.
//
// 왜 있나:
// 디자인 시안이 백엔드보다 앞서 있다. 시안은 주제 뱃지·조회수·댓글수·썸네일·자치구를
// 전제하지만 실제 /api/posts가 주는 건 id/title/content/created_at 넷이 전부다.
// 화면마다 "이 필드가 있으면… 없으면…"을 흩뿌리는 대신, 여기서 한 번에 채워
// 컴포넌트가 항상 완전한 객체만 보게 한다.
//
// 🔴 백엔드가 필드를 실제로 주기 시작하면:
// 아래는 전부 `raw.x ?? 파생값` 패턴이다. 서버가 값을 주면 그대로 쓰고, 안 주면 지어낸다.
// 따라서 백엔드에 컬럼이 생기는 순간 **그 줄의 `?? 파생값` 부분만 지우면 끝**이고
// 컴포넌트는 한 줄도 고칠 필요가 없다.
//
// 🔴 목업/실서버 모드와 무관하게 항상 적용된다(posts.js 참고).
// 실연동으로 스위치를 넘기는 순간 화면이 안 무너지는 게 이 설계의 성패다.

import { DISTRICTS } from '../constants/districts'
import { TOPICS } from '../constants/topics'

// 🔴 파생값은 반드시 id 기반 결정적이어야 한다.
// Math.random()을 쓰면 새로고침할 때마다 같은 글의 조회수가 널뛰고 카토그램 색이
// 춤춘다. 시연 중에 목업이라는 게 그대로 드러난다.
//
// FNV-1a로 문자열을 섞고, 그 결과를 다시 mix해서 비트를 고르게 편다.
// FNV만 쓰면 "d:1", "d:2"처럼 한 글자만 다른 입력이 인접한 해시로 나와
// 자치구가 id 순서대로 줄줄이 배정된다.
function hashString(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // murmur3 finalizer — 인접 입력을 흩어놓는다
  h ^= h >>> 16
  h = Math.imul(h, 0x21f0aaad)
  h ^= h >>> 15
  h = Math.imul(h, 0x735a2d97)
  h ^= h >>> 15
  return h >>> 0
}

// salt를 섞는 이유: 같은 id로 여러 필드를 파생시키는데 salt가 없으면
// 모든 필드가 같은 난수 하나에서 나와 서로 완벽히 상관된다
// (조회수 높은 글이 항상 같은 주제가 되는 식).
function seededInt(id, salt, min, max) {
  const value = hashString(`${salt}:${id}`)
  return min + (value % (max - min + 1))
}

// 자치구 가중치 — 몇 곳을 확실히 진하게 만든다.
//
// 🔴 균등 분포로 만들면 안 된다. 25개 구가 고르게 나오면 홈 카토그램의 색 스케일이
// 죄다 중간톤으로 뭉개져 "HOT" 뱃지도 무의미해지고, 시각화가 아무 말도 하지 않게 된다.
// 실제 서울 커뮤니티도 강남·마포·종로에 글이 몰린다.
const DISTRICT_WEIGHTS = [
  ['강남구', 9], ['마포구', 8], ['종로구', 7], ['성동구', 6], ['송파구', 5],
  ['용산구', 5], ['서초구', 4], ['영등포구', 4], ['중구', 4], ['광진구', 3],
  ['서대문구', 3], ['강서구', 2], ['관악구', 2], ['동대문구', 2], ['은평구', 2],
  ['성북구', 2], ['노원구', 2], ['양천구', 1], ['강동구', 1], ['구로구', 1],
  ['동작구', 1], ['중랑구', 1], ['강북구', 1], ['도봉구', 1], ['금천구', 1],
]

// 가중치를 누적합으로 펼쳐 두고 이진탐색 없이 선형 스캔한다. 25개라 충분히 싸다.
const WEIGHT_TOTAL = DISTRICT_WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0)

/**
 * id로 자치구를 결정적으로 고른다. 가중치가 있어 분포가 불균등하다.
 * @param {number|string} id 게시글 id
 * @returns {string} 자치구 이름
 */
export function pickDistrict(id) {
  let ticket = seededInt(id, 'district', 0, WEIGHT_TOTAL - 1)

  for (const [district, weight] of DISTRICT_WEIGHTS) {
    if (ticket < weight) return district
    ticket -= weight
  }

  // 누적합을 다 돌았는데 남는 경우는 산술적으로 없다. 그래도 undefined를 흘리느니
  // 첫 번째 구로 떨어뜨린다 — 화면이 빈칸을 그리는 것보다 낫다.
  return DISTRICTS[0]
}

/**
 * id로 커뮤니티 주제를 결정적으로 고른다.
 * @param {number|string} id 게시글 id
 * @returns {string} 주제 값 ('일상' 등)
 */
export function pickTopic(id) {
  return TOPICS[seededInt(id, 'topic', 0, TOPICS.length - 1)].value
}

/**
 * 게시글 응답 하나를 화면이 쓰는 형태로 정규화한다.
 *
 * @param {Object} raw 백엔드(또는 목업) 응답 레코드
 * @returns {{
 *   id: number|string,
 *   title: string,
 *   content: string,
 *   createdAt: string,
 *   district: string,
 *   topic: string,
 *   viewCount: number,
 *   commentCount: number,
 *   thumbnail: string|null,
 * }} 모든 필드가 항상 채워진 객체 (thumbnail만 null 가능)
 */
export function normalizePost(raw) {
  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,

    // 🔴 snake_case → camelCase 경계는 여기 한 줄뿐이다.
    // 백엔드 필드명이 화면까지 새어 들어가지 않게 막는 지점.
    createdAt: raw.created_at,

    // ↓ 여기부터 백엔드에 없는 필드. 컬럼이 생기면 `?? …` 뒷부분을 지운다.
    district: raw.district ?? pickDistrict(raw.id),
    topic: raw.topic ?? pickTopic(raw.id),
    viewCount: raw.view_count ?? seededInt(raw.id, 'view', 30, 2400),
    commentCount: raw.comment_count ?? seededInt(raw.id, 'comment', 0, 24),

    // 썸네일은 지어내지 않는다 — 없으면 null을 주고 리스트가 텍스트 카드로 폴백한다.
    // 게시글 이미지는 자치구·조회수와 달리 "그럴듯하게 지어낼" 수 있는 값이 아니다.
    thumbnail: raw.thumbnail ?? null,
  }
}

/**
 * 게시글 배열을 정규화한다.
 * @param {Array<Object>} list 응답 배열
 * @returns {Array<Object>} 정규화된 배열. 순서(최신순)는 그대로 유지한다.
 */
export function normalizePosts(list) {
  // 백엔드가 최신순으로 정렬해서 주므로 여기서 다시 정렬하지 않는다.
  return list.map(normalizePost)
}
