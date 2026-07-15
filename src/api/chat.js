import client from './client'

// 목업 스위치. 이 줄을 공용 모듈로 빼면 목업을 꺼도 목업 청크가 배포물에 남는다.
// 자세한 이유는 locations.js의 주석 참고.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * 챗봇에 질문을 보낸다. 서버는 매 질문을 단발 처리하므로 히스토리는 화면에서만 쌓는다.
 * reply 문자열에는 줄바꿈(\n)이 포함되어 온다.
 * @param {string} message 사용자 질문
 * @returns {Promise<{ reply: string }>}
 */
export async function sendChatMessage(message) {
  if (USE_MOCK) {
    const { mockSendChatMessage } = await import('./mock/chat.mock')
    return mockSendChatMessage(message)
  }

  const response = await client.post('/api/chat', { message })
  return response.data
}
