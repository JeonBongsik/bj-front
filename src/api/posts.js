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
 * 🔴 district는 아직 백엔드 요청 body에 넣지 않는다.
 * posts 테이블에 district 컬럼이 없다. 팀원 쪽 Pydantic 모델이 extra='forbid'면
 * 모르는 필드에 422가 나서 글쓰기 자체가 터진다. 컬럼이 확인되기 전에 보내는 건
 * 이득 없는 도박이라, 목업 모드에서만 인메모리 배열에 보관하고 실서버 모드에서는
 * 조용히 버려진 뒤 normalize가 id 해시로 다시 채운다.
 *
 * 🔴 컬럼이 생기면 아래 client.post의 body에 district만 추가하면 끝이다.
 * (updatePost도 같이 고칠 것)
 *
 * @param {{ title: string, content: string, password: string, district?: string }} payload
 * @returns {Promise<{ message: string, post_id: number }>}
 */
export async function createPost({ title, content, password, district }) {
  if (USE_MOCK) {
    const { mockCreatePost } = await import('./mock/posts.mock')
    return mockCreatePost({ title, content, password, district })
  }

  const response = await client.post('/api/posts', { title, content, password })
  return response.data
}

/**
 * 게시글을 수정한다. 비밀번호 불일치 시 403이 발생한다.
 *
 * 🔴 createPost와 같은 이유로 district는 백엔드 body에서 뺀다.
 *
 * @param {number|string} id 게시글 ID
 * @param {{ title: string, content: string, password: string, district?: string }} payload
 * @returns {Promise<{ message: string }>}
 */
export async function updatePost(id, { title, content, password, district }) {
  if (USE_MOCK) {
    const { mockUpdatePost } = await import('./mock/posts.mock')
    return mockUpdatePost(id, { title, content, password, district })
  }

  const response = await client.put(`/api/posts/${id}`, { title, content, password })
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
