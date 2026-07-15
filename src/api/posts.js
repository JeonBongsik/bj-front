import client from './client'
import { normalizePost, normalizePosts } from './normalize'

// 목업 스위치. 이 줄을 공용 모듈로 빼면 목업을 꺼도 목업 청크가 배포물에 남는다.
// 자세한 이유는 locations.js의 주석 참고.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// 🔴 조회 함수는 목업/실서버 어느 쪽을 타든 반드시 normalize를 통과시킨다.
// 한쪽만 통과시키면 VITE_USE_MOCK을 끄는 순간 화면이 조용히 무너진다.
// 어댑터가 무슨 일을 하는지는 normalize.js 참고.

/**
 * 게시글 목록을 조회한다.
 * 백엔드가 최신순으로 정렬해서 주므로 프론트에서 다시 정렬하지 않는다.
 * @returns {Promise<Array<Object>>} 정규화된 게시글 배열
 */
export async function fetchPosts() {
  if (USE_MOCK) {
    const { mockFetchPosts } = await import('./mock/posts.mock')
    return normalizePosts(await mockFetchPosts())
  }

  const response = await client.get('/api/posts')
  return normalizePosts(response.data)
}

/**
 * 게시글 하나를 조회한다.
 * @param {number|string} id 게시글 ID
 * @returns {Promise<Object>} 정규화된 게시글 객체
 */
export async function fetchPost(id) {
  if (USE_MOCK) {
    const { mockFetchPost } = await import('./mock/posts.mock')
    return normalizePost(await mockFetchPost(id))
  }

  const response = await client.get(`/api/posts/${id}`)
  return normalizePost(response.data)
}

/**
 * 게시글을 작성한다.
 *
 * 🔴 district는 선택이 아니라 필수다. 백엔드 posts.district가 nullable=False이고
 * Pydantic이 25개 자치구 목록으로 검증한다. 빼고 보내면 422가 나서 글쓰기가 통째로 터진다.
 *   { "type": "missing", "loc": ["body", "district"], "msg": "Field required" }
 * 목록에 없는 구를 보내도 422다("유효하지 않은 서울시 자치구 구역입니다").
 *
 * 성공 응답은 201이다(200 아님). axios는 2xx를 다 통과시키므로 분기할 필요는 없다.
 *
 * @param {{ title: string, content: string, password: string, district: string }} payload
 * @returns {Promise<{ message: string, post_id: number }>}
 */
export async function createPost({ title, content, password, district }) {
  if (USE_MOCK) {
    const { mockCreatePost } = await import('./mock/posts.mock')
    return mockCreatePost({ title, content, password, district })
  }

  const response = await client.post('/api/posts', { title, content, password, district })
  return response.data
}

/**
 * 게시글을 수정한다. 비밀번호 불일치 시 403이 발생한다.
 *
 * 🔴 createPost와 마찬가지로 district는 필수다. 백엔드 PostUpdate가 요구하므로
 * "제목만 고치는" 요청에도 반드시 실어 보내야 한다. 부분 수정(PATCH)은 없다.
 *
 * @param {number|string} id 게시글 ID
 * @param {{ title: string, content: string, password: string, district: string }} payload
 * @returns {Promise<{ message: string }>}
 */
export async function updatePost(id, { title, content, password, district }) {
  if (USE_MOCK) {
    const { mockUpdatePost } = await import('./mock/posts.mock')
    return mockUpdatePost(id, { title, content, password, district })
  }

  const response = await client.put(`/api/posts/${id}`, { title, content, password, district })
  return response.data
}

/**
 * 게시글을 삭제한다. 비밀번호 불일치 시 403이 발생한다.
 * axios의 delete는 두 번째 인자를 body가 아닌 config로 받으므로 반드시 { data }로 감싼다.
 * @param {number|string} id 게시글 ID
 * @param {string} password 평문 비밀번호
 * @returns {Promise<{ message: string }>}
 */
export async function deletePost(id, password) {
  if (USE_MOCK) {
    const { mockDeletePost } = await import('./mock/posts.mock')
    return mockDeletePost(id, password)
  }

  const response = await client.delete(`/api/posts/${id}`, { data: { password } })
  return response.data
}
