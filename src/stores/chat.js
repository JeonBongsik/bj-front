import { ref } from 'vue'
import { defineStore } from 'pinia'
import { sendChatMessage } from '../api/chat'
import { toErrorMessage } from '../api/errorMessage'

// 챗봇 대화 스토어
//
// 🔴 서버는 매 질문을 단발로 처리한다. 대화 히스토리를 기억하지 않는다.
// API는 POST /api/chat { message } → { reply }가 전부다.
// 따라서 히스토리는 여기(화면)에만 쌓이고, 서버로 되돌려 보내지 않는다.
// 이전 대화를 message에 이어 붙이려 하지 말 것 — 백엔드가 그런 계약이 아니다.
//
// 왜 Pinia인가: 프로젝트 규칙이 Pinia를 "화면 간 공유 상태(챗봇 히스토리 등)"에 쓰라고
// 명시한 바로 그 용례다. 위젯이 App.vue에 전역으로 떠 있어 화면을 옮겨도 대화가 남는다.
export const useChatStore = defineStore('chat', () => {
  // { id, role: 'user' | 'bot', text, isError? }
  const messages = ref([])
  const sending = ref(false)

  // v-for의 key로 쓴다. 같은 문장을 두 번 보낼 수 있으므로 내용으로는 구분할 수 없다.
  let nextId = 1

  function push(role, text, isError = false) {
    messages.value.push({ id: nextId++, role, text, isError })
  }

  /**
   * 질문을 보내고 답변을 히스토리에 쌓는다.
   * 던지지 않는다 — 실패도 대화의 한 줄로 남는다.
   * @param {string} text 사용자 질문
   */
  async function send(text) {
    const question = String(text ?? '').trim()
    // 빈 질문을 보낼 이유가 없고, 답변을 기다리는 중에 또 보내면 순서가 꼬인다.
    if (!question || sending.value) return

    push('user', question)
    sending.value = true

    try {
      const { reply } = await sendChatMessage(question)
      push('bot', reply)
    } catch (err) {
      // 🔴 에러를 화면 전체로 띄우지 않는다. 대화창에서는 에러도 대화의 한 줄이다.
      // 사용자가 앞선 대화를 잃지 않고 바로 다시 물어볼 수 있어야 한다.
      push('bot', toErrorMessage(err), true)
    } finally {
      sending.value = false
    }
  }

  /** 대화를 비운다. */
  function reset() {
    messages.value = []
  }

  return { messages, sending, send, reset }
})
