import client from './client'

// 목업 스위치. 이 줄을 공용 모듈로 빼면 목업을 꺼도 목업 청크가 배포물에 남는다.
// 자세한 이유는 locations.js의 주석 참고.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * 게시글 목록을 조회한다.
 * 백엔드가 최신순으로 정렬해서 주므로 프론트에서 다시 정렬하지 않는다.
 * @returns {Promise<Array>} 게시글 배열
 */
export async function fetchPosts() {
  if (USE_MOCK) {
    const { mockFetchPosts } = await import('./mock/posts.mock')
    return mockFetchPosts()
  }

  const response = await client.get('/api/posts')
  return response.data
}

/**
 * 게시글 하나를 조회한다.
 * @param {number|string} id 게시글 ID
 * @returns {Promise<Object>} 게시글 객체
 */
export async function fetchPost(id) {
  if (USE_MOCK) {
    const { mockFetchPost } = await import('./mock/posts.mock')
    return mockFetchPost(id)
  }

  const response = await client.get(`/api/posts/${id}`)
  return response.data
}

/**
 * 게시글을 작성한다.
 * @param {{ title: string, content: string, password: string }} payload
 * @returns {Promise<{ message: string, post_id: number }>}
 */
export async function createPost({ title, content, password }) {
  if (USE_MOCK) {
    const { mockCreatePost } = await import('./mock/posts.mock')
    return mockCreatePost({ title, content, password })
  }

  const response = await client.post('/api/posts', { title, content, password })
  return response.data
}

/**
 * 게시글을 수정한다. 비밀번호 불일치 시 403이 발생한다.
 * @param {number|string} id 게시글 ID
 * @param {{ title: string, content: string, password: string }} payload
 * @returns {Promise<{ message: string }>}
 */
export async function updatePost(id, { title, content, password }) {
  if (USE_MOCK) {
    const { mockUpdatePost } = await import('./mock/posts.mock')
    return mockUpdatePost(id, { title, content, password })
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
