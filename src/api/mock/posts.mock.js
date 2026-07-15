import { sleep } from './delay'
import { makeApiError, NOT_FOUND_DETAIL, PASSWORD_MISMATCH_DETAIL } from './errors'

// 게시판 목업 (인메모리)
//
// 모듈 스코프 배열이 곧 DB다. 작성/수정/삭제가 실제로 반영되므로
// 백엔드 없이도 게시판 전체 흐름을 눈으로 검증할 수 있다.
// 새로고침하면 초기 상태로 돌아간다 — 목업 한정이라 저장소는 두지 않는다.
//
// 🔴 비밀번호는 평문으로 저장·비교한다. (과제에 명시된 의도된 설계 — 해싱 금지)
// 단, 응답에는 절대 포함하지 않는다. 백엔드도 password를 내려주지 않는다.

/**
 * 백엔드의 created_at 형식("2026-07-14T15:30:00")에 맞춘 문자열을 만든다.
 * toISOString()은 UTC로 바꾸고 밀리초·Z를 붙이므로 쓰지 않는다.
 * @param {Date} date
 * @returns {string}
 */
function formatCreatedAt(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

// 시드 데이터. 페이지네이션을 검증하려면 한 페이지를 넘겨야 하므로 넉넉히 둔다.
const SEED = [
  ['한강 나들이 좋은 곳 추천해요', '오늘 양화한강공원 다녀왔는데 사람도 적당하고 좋았습니다.\n돗자리 하나 챙겨가시면 반나절은 그냥 갑니다.'],
  ['성수동 카페 골목 요즘 어떤가요?', '주말에 가려는데 웨이팅 많이 긴지 궁금합니다. 가보신 분 계신가요?'],
  ['서울숲 주차 팁 공유합니다', '주말엔 공영주차장이 오전 10시면 거의 찹니다.\n뚝섬역 쪽에 대고 걸어오는 게 마음 편해요.'],
  ['광장시장 빈대떡 줄 서서 먹을 만한가요', '관광객이 너무 많아졌다는 말이 있어서요. 최근에 가보신 분 후기 부탁드려요.'],
  ['북촌 한옥마을 조용한 시간대', '평일 오전 9시쯤 가면 정말 한산합니다. 사진 찍기 좋아요.'],
  ['남산타워 야경 보러 가는 법', '케이블카 줄이 길면 그냥 버스 타는 게 빠릅니다.\n충무로역에서 남산순환버스 있어요.'],
  ['DDP 전시 정보 어디서 보나요', '가끔 무료 전시도 하던데 공지를 어디서 확인하는지 아시는 분?'],
  ['이태원 요즘 분위기 어떤가요', '오랜만에 가보려는데 예전이랑 많이 달라졌나요?'],
  ['망원시장 먹거리 추천', '고로케랑 닭강정은 기본이고, 칼국수집도 괜찮았습니다.'],
  ['연남동 산책 코스 질문', '경의선숲길 어디서 시작하는 게 제일 좋을까요?'],
  ['혼자 가기 좋은 서울 명소 있을까요', '평일에 휴가라 혼자 돌아다니려고 합니다. 추천 부탁드려요.'],
  ['잠실 롯데타워 전망대 후기', '생각보다 사람이 많진 않았고, 해질녘에 올라가니 뷰가 좋았습니다.\n예매하고 가시는 걸 추천합니다.'],
]

// created_at을 서로 다르게 주기 위해 기준 시각에서 한 시간씩 뒤로 민다.
const SEED_BASE = new Date(2026, 6, 14, 15, 30, 0) // 2026-07-14 15:30:00

let posts = SEED.map(([title, content], index) => ({
  id: index + 1,
  title,
  content,
  password: '1234', // 목업 확인용 공통 비밀번호
  created_at: formatCreatedAt(new Date(SEED_BASE.getTime() - index * 60 * 60 * 1000)),
}))

// 다음에 부여할 id. 백엔드의 AUTOINCREMENT처럼 삭제해도 재사용하지 않는다.
let nextId = posts.length + 1

/** 응답에서 password를 제거한다. 백엔드는 password를 내려주지 않는다. */
function toResponse({ password, ...rest }) {
  return rest
}

/** id로 게시글을 찾는다. 라우트 파라미터가 문자열이므로 문자열로 비교한다. */
function findPost(id) {
  return posts.find((post) => String(post.id) === String(id))
}

/**
 * 게시글 목록을 반환한다. 백엔드처럼 최신순으로 정렬해서 준다.
 * @returns {Promise<Array>}
 */
export async function mockFetchPosts() {
  await sleep()

  return [...posts]
    .sort((a, b) => {
      // 같은 시각이면 나중에 만들어진 글(=id가 큰 글)이 위로 온다.
      if (a.created_at === b.created_at) return b.id - a.id
      return a.created_at < b.created_at ? 1 : -1
    })
    .map(toResponse)
}

/**
 * 게시글 하나를 반환한다.
 * @param {number|string} id
 * @returns {Promise<Object>} 없으면 404
 */
export async function mockFetchPost(id) {
  await sleep()

  const post = findPost(id)
  if (!post) throw makeApiError(404, NOT_FOUND_DETAIL)

  return toResponse(post)
}

/**
 * 게시글을 작성한다.
 * @param {{ title: string, content: string, password: string }} payload
 * @returns {Promise<{ message: string, post_id: number }>}
 */
export async function mockCreatePost({ title, content, password }) {
  await sleep()

  const post = {
    id: nextId++,
    title,
    content,
    password,
    created_at: formatCreatedAt(new Date()),
  }
  posts.push(post)

  return { message: '게시글이 작성되었습니다.', post_id: post.id }
}

/**
 * 게시글을 수정한다. 비밀번호가 다르면 403.
 * @param {number|string} id
 * @param {{ title: string, content: string, password: string }} payload
 * @returns {Promise<{ message: string }>}
 */
export async function mockUpdatePost(id, { title, content, password }) {
  await sleep()

  const post = findPost(id)
  if (!post) throw makeApiError(404, NOT_FOUND_DETAIL)
  if (post.password !== password) throw makeApiError(403, PASSWORD_MISMATCH_DETAIL)

  post.title = title
  post.content = content
  // created_at은 작성 시각이므로 수정해도 그대로 둔다.

  return { message: '게시글이 수정되었습니다.' }
}

/**
 * 게시글을 삭제한다. 비밀번호가 다르면 403.
 * @param {number|string} id
 * @param {string} password
 * @returns {Promise<{ message: string }>}
 */
export async function mockDeletePost(id, password) {
  await sleep()

  const post = findPost(id)
  if (!post) throw makeApiError(404, NOT_FOUND_DETAIL)
  if (post.password !== password) throw makeApiError(403, PASSWORD_MISMATCH_DETAIL)

  posts = posts.filter((item) => item.id !== post.id)

  return { message: '게시글이 삭제되었습니다.' }
}
