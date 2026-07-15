import client from './client'

// 목업 스위치. 이 줄을 공용 모듈로 빼면 목업을 꺼도 목업 청크가 배포물에 남는다.
// 자세한 이유는 locations.js의 주석 참고.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// 🔴 챗봇만 타임아웃을 따로 준다. client.js의 기본값은 10초인데 그걸론 턱없이 모자란다.
// 실측(Render 배포본): 6.3초 ~ 24.4초. 짧은 인사는 통과하지만 "3일 코스 짜줘" 같은
// 진짜 물어볼 만한 질문일수록 오래 걸려서 확실히 실패한다 — 챗봇이 되다 말다 하는 것처럼 보인다.
// 백엔드가 OpenAI 응답을 다 받은 뒤에야 한 번에 돌려주는 구조(스트리밍 아님)라 어쩔 수 없다.
//
// 60초인 이유: 최대 실측치(24초)의 두 배쯤 여유를 두되, Render 무료 플랜이 잠들었다 깨는
// 콜드 스타트(30초+)가 앞에 붙는 경우까지 덮는다.
// 🔴 client.js의 전역 타임아웃을 올려서 해결하지 말 것. 목록·상세 조회는 1초면 오는데,
// 서버가 죽었을 때 사용자가 스피너를 60초씩 보게 된다. 느린 건 챗봇 하나뿐이다.
const CHAT_TIMEOUT_MS = 60000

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

  const response = await client.post('/api/chat', { message }, { timeout: CHAT_TIMEOUT_MS })
  return response.data
}
