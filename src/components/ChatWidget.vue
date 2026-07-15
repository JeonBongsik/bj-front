<script setup>
// 챗봇 위젯 — 전역 플로팅
//
// 접힌 상태 = 오른쪽 아래 파란 알약 버튼("뭐든 물어봐요") / 펼친 상태 = 440px 대화창.
// 모바일에서는 대화창이 전체화면이 된다(작은 화면에 작은 창을 띄우면 못 쓴다).
//
// 🔴 이건 모달이 아니다. BaseModal을 쓰지 않는다.
// 배경 스크롤을 잠그면 안 되고, 사용자가 뒤 화면을 보면서 물어볼 수 있어야 한다.
//
// 대화 히스토리와 전송은 스토어가 갖는다. 이 컴포넌트는 표시와 열고 닫기만 안다.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowUp, X } from '@lucide/vue'
import { useChatStore } from '../stores/chat'

const chat = useChatStore()

const open = ref(false)
const draft = ref('')
const listEl = ref(null)
const inputEl = ref(null)

// 대화가 비었을 때 보여주는 첫 질문 제안.
//
// 🔴 시안은 봇 답변 밑에도 칩을 그리지만 그건 못 따라 한다.
// 서버 응답은 { reply } 문자열 하나뿐이라 "관련 질문"을 줄 수 없다. 답변마다 칩을 붙이면
// 봇이 맥락을 읽고 제안한 것처럼 보이는 거짓말이 된다. 그래서 시작 화면에만 둔다.
//
// 문구는 목업의 키워드(관광지·축제·숙박·쇼핑)에 걸리도록 골랐다. 실서버에서도 평범한 질문이다.
const QUICK_QUESTIONS = [
  '가볼 만한 관광지 추천해줘',
  '요즘 하는 축제 있어?',
  '숙소는 어디가 좋아?',
  '쇼핑은 어디서 해?',
]

// 새 줄이 쌓이면 맨 아래로 내린다. 안 그러면 답변이 화면 밖에 생긴다.
// nextTick이 필요한 이유: DOM에 그려지기 전에는 scrollHeight가 옛 값이다.
async function scrollToBottom() {
  await nextTick()
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
}

watch(() => chat.messages.length, scrollToBottom)
// '답변 작성 중' 표시가 나타나고 사라질 때도 높이가 바뀐다.
watch(() => chat.sending, scrollToBottom)

// 열 때는 맨 아래(=가장 최근 대화)를 보여주고 입력칸에 커서를 둔다.
// 버튼을 눌러 연 사람은 바로 타이핑할 생각이지 입력칸을 또 클릭할 생각이 없다.
watch(open, (isOpen) => {
  if (!isOpen) return
  scrollToBottom()
  nextTick(() => inputEl.value?.focus())
})

async function send(text) {
  if (!text.trim() || chat.sending) return

  // 먼저 비운다. 응답을 기다리는 동안 입력칸에 옛 질문이 남아 있으면
  // 사용자가 전송이 안 된 줄 알고 다시 누른다.
  draft.value = ''
  await chat.send(text)
}

function onSubmit() {
  send(draft.value)
}

/**
 * 다른 화면이 "챗봇 열어줘"라고 보내는 신호.
 *
 * 🔴 열림 상태(open)는 이 컴포넌트 안의 ref라 바깥에서 직접 못 건드린다. 그렇다고
 * 이것만을 위해 스토어에 상태를 만들면 열고 닫기의 주인이 둘로 갈라진다.
 * 그래서 바깥은 window 이벤트로 신호만 보내고, 여는 판단은 여기가 한다.
 *
 * 지금 보내는 곳: HomeView의 히어로 CTA "챗봇한테 물어보기".
 * 이미 열려 있으면 watch(open)이 안 돌아 포커스가 안 가므로 여기서 직접 넣는다.
 */
function openFromEvent() {
  if (open.value) {
    nextTick(() => inputEl.value?.focus())
    return
  }

  open.value = true
}

onMounted(() => window.addEventListener('localhub:chat-open', openFromEvent))
onBeforeUnmount(() => window.removeEventListener('localhub:chat-open', openFromEvent))
</script>

<template>
  <!-- 접힌 상태 -->
  <button
    v-if="!open"
    type="button"
    class="launcher"
    aria-label="챗봇 열기"
    @click="open = true"
  >
    <span class="launcher-mark" aria-hidden="true"></span>
    <span>뭐든 물어봐요</span>
  </button>

  <!-- 펼친 상태 -->
  <section v-else class="panel" aria-label="로컬허브 도우미">
    <header class="head">
      <span class="head-mark" aria-hidden="true"></span>
      <div class="head-text">
        <h2 class="head-title tight">로컬허브 도우미</h2>
        <p class="head-sub">서울 여행, 뭐든 물어보세요</p>
      </div>
      <button
        v-if="chat.messages.length > 0"
        type="button"
        class="head-button"
        @click="chat.reset()"
      >
        대화 지우기
      </button>
      <button type="button" class="head-button icon" aria-label="챗봇 닫기" @click="open = false">
        <X :size="18" />
      </button>
    </header>

    <div ref="listEl" class="list">
      <!-- 대화가 없을 때. 무엇을 물어보면 되는지 알려준다.
           🔴 시안 인사말은 '맛집'을 언급하지만 우리에겐 음식점 데이터가 없다.
           없는 걸 안내하면 첫 질문부터 "그건 없습니다"로 답하게 되므로 실제 7종만 적는다. -->
      <template v-if="chat.messages.length === 0">
        <div class="row bot">
          <p class="bubble">
            안녕하세요! 서울의 관광지·문화시설·축제·숙박·쇼핑 정보를 안내해 드려요.{{ '\n' }}
            뭐가 궁금하세요?
          </p>
        </div>

        <ul class="quick">
          <li v-for="question in QUICK_QUESTIONS" :key="question">
            <button type="button" class="quick-chip" @click="send(question)">
              {{ question }}
            </button>
          </li>
        </ul>
      </template>

      <!-- 🔴 .bubble에 white-space: pre-line이 없으면 답변의 \n이 무시되어 한 덩어리로 뭉친다 -->
      <div v-for="message in chat.messages" :key="message.id" class="row" :class="message.role">
        <p class="bubble" :class="{ error: message.isError }">{{ message.text }}</p>
      </div>

      <!-- 목업 지연이 900ms다. 이게 없으면 사용자는 멈춘 줄 안다. -->
      <div v-if="chat.sending" class="row bot">
        <p class="bubble typing" role="status">답변을 작성하고 있어요…</p>
      </div>
    </div>

    <form class="composer" @submit.prevent="onSubmit">
      <input
        ref="inputEl"
        v-model="draft"
        type="text"
        class="input"
        placeholder="메시지를 입력하세요…"
        aria-label="질문 입력"
        :disabled="chat.sending"
      />
      <button type="submit" class="send" aria-label="보내기" :disabled="!draft.trim() || chat.sending">
        <ArrowUp :size="18" />
      </button>
    </form>
  </section>
</template>

<style scoped>
/* 접힌 상태 — 파란 알약 */
.launcher {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px 22px 15px 18px;
  border: none;
  border-radius: 18px;
  background: var(--color-primary);
  color: #fff;
  box-shadow: var(--shadow-fab);
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  transition: background var(--transition);
}

.launcher:hover {
  background: var(--color-primary-hover);
}

/* 봇 마크 — 흰 원 안에 파란 점. 헤더 아바타와 같은 표식이다. */
.launcher-mark {
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 50%;
  background: #fff;
  background-image: radial-gradient(circle at center, var(--color-primary) 0 4.5px, transparent 4.5px);
}

.panel {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  /* 🔴 z-index 50 — 모달(BaseModal의 오버레이는 100)보다 아래다.
     모달이 열렸는데 챗봇이 그 위에 뜨면 안 된다. */
  z-index: 50;
  display: flex;
  flex-direction: column;
  width: 440px;
  height: 560px;
  /* 화면이 작으면 화면에 맞춘다 */
  max-height: calc(100svh - var(--space-5));
  border-radius: var(--radius-modal);
  background: var(--color-surface);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
}

/* 파란 헤더 */
.head {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: none;
  padding: 18px 20px;
  background: var(--color-primary);
}

.head-mark {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  background: #fff;
  background-image: radial-gradient(circle at center, var(--color-primary) 0 6.5px, transparent 6.5px);
}

.head-text {
  flex: 1;
  min-width: 0;
}

.head-title {
  margin: 0;
  color: #fff;
  font-size: 18px;
  font-weight: 800;
}

.head-sub {
  margin: 0;
  /* 파란 헤더 위의 흐린 흰색. 토큰 팔레트에 on-primary 계열이 없어 시안 값을 그대로 쓴다. */
  color: #cfe1ff;
  font-size: 15px;
  font-weight: 500;
}

.head-button {
  flex: none;
  padding: var(--space-1) var(--space-2);
  border: none;
  border-radius: var(--radius-chip);
  background: transparent;
  color: #cfe1ff;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.head-button:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

.head-button.icon {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-1);
}

.head-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 1px;
}

.list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding: 22px 18px;
  background: var(--color-fill);
}

.row {
  display: flex;
}

.row.user {
  justify-content: flex-end;
}

.bubble {
  max-width: 84%;
  margin: 0;
  padding: 14px 16px;
  font-size: 17px;
  line-height: 1.6;
  /* 🔴 답변에 \n이 들어온다. 이게 없으면 한 덩어리로 뭉친다. */
  white-space: pre-line;
  /* 한글은 단어 중간에서 끊지 않는다. 단, 긴 URL은 넘치므로 anywhere로 풀어 준다. */
  word-break: keep-all;
  overflow-wrap: anywhere;
}

/* 말풍선 꼬리 — 보낸 쪽 모서리만 각지게 */
.row.bot .bubble {
  border-radius: 6px 18px 18px 18px;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
}

.row.user .bubble {
  border-radius: 18px 6px 18px 18px;
  background: var(--color-primary);
  color: #fff;
}

.row.bot .bubble.error {
  background: var(--color-danger-weak);
  color: var(--color-danger);
  box-shadow: none;
}

.typing {
  color: var(--color-text-muted);
}

/* 빠른 질문 칩 */
.quick {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.quick-chip {
  padding: 8px 14px;
  border: none;
  border-radius: 16px;
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: background var(--transition);
}

.quick-chip:hover {
  background: #dbe9ff;
}

.quick-chip:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.composer {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  padding: 14px 16px;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.input {
  flex: 1;
  min-width: 0;
  padding: 13px 18px;
  border: none;
  border-radius: 22px;
  background: var(--color-input-bg);
  color: var(--color-text);
  font: inherit;
  font-size: 17px;
}

.input::placeholder {
  color: var(--color-text-faint);
  font-weight: 500;
}

.input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.send {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  cursor: pointer;
  transition: background var(--transition);
}

.send:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.send:disabled {
  background: var(--color-border);
  color: var(--color-text-faint);
  cursor: default;
}

.send:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* 🔴 모바일은 전체화면. 좁은 화면에 440px 창을 띄우면 아무것도 안 보인다. */
@media (max-width: 600px) {
  .panel {
    inset: 0;
    width: 100%;
    height: 100%;
    max-height: none;
    border-radius: 0;
  }
}
</style>
