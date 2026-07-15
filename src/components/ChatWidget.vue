<script setup>
// 챗봇 위젯 — 전역 플로팅
//
// 접힌 상태 = 오른쪽 아래 동그란 버튼 / 펼친 상태 = 대화창.
// 모바일에서는 대화창이 전체화면이 된다(작은 화면에 작은 창을 띄우면 못 쓴다).
//
// 🔴 이건 모달이 아니다. BaseModal을 쓰지 않는다.
// 배경 스크롤을 잠그면 안 되고, 사용자가 뒤 화면을 보면서 물어볼 수 있어야 한다.
//
// 대화 히스토리와 전송은 스토어가 갖는다. 이 컴포넌트는 표시와 열고 닫기만 안다.
import { nextTick, ref, watch } from 'vue'
import { useChatStore } from '../stores/chat'

const chat = useChatStore()

const open = ref(false)
const draft = ref('')
const listEl = ref(null)

// 새 줄이 쌓이면 맨 아래로 내린다. 안 그러면 답변이 화면 밖에 생긴다.
// nextTick이 필요한 이유: DOM에 그려지기 전에는 scrollHeight가 옛 값이다.
async function scrollToBottom() {
  await nextTick()
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
}

watch(() => chat.messages.length, scrollToBottom)
// '답변 작성 중' 표시가 나타나고 사라질 때도 높이가 바뀐다.
watch(() => chat.sending, scrollToBottom)

// 열 때도 맨 아래(=가장 최근 대화)를 보여준다.
watch(open, (isOpen) => {
  if (isOpen) scrollToBottom()
})

async function onSubmit() {
  const text = draft.value
  if (!text.trim() || chat.sending) return

  // 먼저 비운다. 응답을 기다리는 900ms 동안 입력칸에 옛 질문이 남아 있으면
  // 사용자가 전송이 안 된 줄 알고 다시 누른다.
  draft.value = ''
  await chat.send(text)
}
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
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  </button>

  <!-- 펼친 상태 -->
  <section v-else class="panel" aria-label="챗봇">
    <header class="head">
      <h2 class="head-title">LocalHub 챗봇</h2>
      <button
        v-if="chat.messages.length > 0"
        type="button"
        class="head-button"
        @click="chat.reset()"
      >
        대화 지우기
      </button>
      <button type="button" class="head-button" aria-label="챗봇 닫기" @click="open = false">×</button>
    </header>

    <div ref="listEl" class="list">
      <!-- 대화가 없을 때. 무엇을 물어보면 되는지 알려준다. -->
      <p v-if="chat.messages.length === 0" class="intro">
        서울의 관광지·문화시설·축제·숙박·쇼핑 정보를 안내해 드립니다.{{ '\n' }}
        예를 들어 "서울에서 가볼 만한 관광지 알려줘" 처럼 물어보세요.
      </p>

      <!-- 🔴 .text에 white-space: pre-line이 없으면 답변의 \n이 무시되어 한 덩어리로 뭉친다 -->
      <div
        v-for="message in chat.messages"
        :key="message.id"
        class="row"
        :class="message.role"
      >
        <p class="text" :class="{ error: message.isError }">{{ message.text }}</p>
      </div>

      <!-- 목업 지연이 900ms다. 이게 없으면 사용자는 멈춘 줄 안다. -->
      <div v-if="chat.sending" class="row bot">
        <p class="text typing" role="status">답변을 작성하고 있습니다…</p>
      </div>
    </div>

    <form class="composer" @submit.prevent="onSubmit">
      <input
        v-model="draft"
        type="text"
        class="input"
        placeholder="무엇이든 물어보세요"
        aria-label="질문 입력"
        :disabled="chat.sending"
      />
      <button type="submit" class="send" :disabled="!draft.trim() || chat.sending">보내기</button>
    </form>
  </section>
</template>

<style scoped>
.launcher {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-surface);
  box-shadow: var(--shadow-card);
  cursor: pointer;
}

.launcher:hover {
  opacity: 0.9;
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
  width: 360px;
  height: 520px;
  /* 화면이 작으면 화면에 맞춘다 */
  max-height: calc(100svh - var(--space-5));
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.head-title {
  margin: 0;
  margin-right: auto;
  font-size: 15px;
}

.head-button {
  padding: var(--space-1) var(--space-2);
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-weak);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.head-button:hover {
  background: var(--color-bg);
  color: var(--color-text);
}

.list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-3);
}

.intro {
  margin: 0;
  color: var(--color-text-weak);
  font-size: 14px;
  /* 안내 문구에도 줄바꿈이 있다 */
  white-space: pre-line;
}

.row {
  display: flex;
  margin-bottom: var(--space-2);
}

.row.user {
  justify-content: flex-end;
}

.text {
  max-width: 85%;
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: 14px;
  line-height: 1.5;
  /* 🔴 답변에 \n이 들어온다. 이게 없으면 한 덩어리로 뭉친다. */
  white-space: pre-line;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.row.user .text {
  background: var(--color-primary);
  color: var(--color-surface);
}

.row.bot .text {
  background: var(--color-bg);
  color: var(--color-text);
}

.row.bot .text.error {
  background: var(--color-surface);
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
}

.typing {
  color: var(--color-text-weak);
}

.composer {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-2);
  border-top: 1px solid var(--color-border);
}

.input {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 14px;
}

.input:focus {
  outline: 2px solid var(--color-primary);
  outline-offset: -1px;
}

.input:disabled {
  background: var(--color-bg);
}

.send {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-sm);
  background: var(--color-primary);
  color: var(--color-surface);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.send:disabled {
  cursor: default;
  opacity: 0.6;
}

/* 🔴 모바일은 전체화면. 좁은 화면에 360px 창을 띄우면 아무것도 안 보인다. */
@media (max-width: 600px) {
  .panel {
    inset: 0;
    width: 100%;
    height: 100%;
    max-height: none;
    border: none;
    border-radius: 0;
  }
}
</style>
