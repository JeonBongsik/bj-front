<script setup>
// 비밀번호 확인 모달 — 받아서 쏘기만 한다
//
// 이 앱의 유일한 권한 확인 지점이다. 로그인·세션이 없는 익명 게시판이고,
// 권한은 "입력한 비밀번호가 글의 비밀번호와 같은가" 하나로만 정해진다.
//
// 🔴 비밀번호는 평문으로 다룬다. 해싱하지 않는다 —
// 과제 의뢰서에 명시된 의도된 교육용 설계다. 여기서 "개선"하지 말 것.
// 애초에 비교는 백엔드가 하고, 응답에 password는 오지 않는다.
//
// 🔴 이 컴포넌트는 API를 모른다. submit을 쏠 뿐이고,
// 실제 호출(PUT/DELETE)과 403 분기는 쓰는 쪽(PostDetailView)이 한다.
import { ref, watch } from 'vue'
import BaseModal from './BaseModal.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  submitLabel: { type: String, default: '확인' },
  // 요청이 진행 중인 동안 중복 제출을 막는다
  loading: { type: Boolean, default: false },
  // 🔴 이미 한국어로 변환된 문자열을 받는다. 에러 객체가 아니다.
  // 변환은 쓰는 쪽이 toErrorMessage로 한다.
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'close'])

const password = ref('')

// 모달이 닫힐 때 입력을 비운다.
// 안 비우면 다음에 열 때 이전 비밀번호가 남아 있다.
watch(
  () => props.open,
  (open) => {
    if (!open) password.value = ''
  },
)

function onSubmit() {
  // 빈 비밀번호로 요청을 보낼 이유가 없다. 서버 왕복을 아낀다.
  if (!password.value || props.loading) return
  emit('submit', password.value)
}
</script>

<template>
  <!-- initial-focus로 입력란을 지정한다. BaseModal이 열릴 때 여기에 포커스한다.
       직접 focus()를 부르면 BaseModal의 nextTick 포커스와 경합이 난다. -->
  <BaseModal
    :open="open"
    :label="title"
    initial-focus="input[type='password']"
    @close="emit('close')"
  >
    <div class="content">
      <h2 class="title">{{ title }}</h2>
      <p v-if="description" class="description">{{ description }}</p>

      <!-- @submit.prevent — Enter로 제출되게 하되 페이지가 새로고침되지 않게 한다 -->
      <form @submit.prevent="onSubmit">
        <label class="label" for="post-password">비밀번호</label>
        <input
          id="post-password"
          v-model="password"
          type="password"
          class="input"
          autocomplete="off"
          :disabled="loading"
        />

        <!-- 🔴 403은 모달 안에 띄운다. 모달을 닫고 화면 어딘가에 띄우면
             사용자가 비밀번호를 다시 입력하러 돌아와야 한다. -->
        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

        <div class="actions">
          <button type="button" class="button cancel" :disabled="loading" @click="emit('close')">
            취소
          </button>
          <button type="submit" class="button confirm" :disabled="!password || loading">
            {{ loading ? '확인 중…' : submitLabel }}
          </button>
        </div>
      </form>
    </div>
  </BaseModal>
</template>

<style scoped>
.content {
  padding: var(--space-4);
}

.title {
  margin: 0;
  font-size: 18px;
  /* 닫기 버튼과 겹치지 않게 */
  padding-right: var(--space-4);
}

.description {
  margin: var(--space-2) 0 0;
  color: var(--color-text-weak);
  font-size: 14px;
}

.label {
  display: block;
  margin: var(--space-3) 0 var(--space-1);
  font-size: 14px;
}

.input {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.input:focus {
  outline: 2px solid var(--color-primary);
  outline-offset: -1px;
}

.input:disabled {
  background: var(--color-bg);
}

.error {
  margin: var(--space-2) 0 0;
  color: var(--color-danger);
  font-size: 14px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.button {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  font: inherit;
  cursor: pointer;
}

.button:disabled {
  cursor: default;
  opacity: 0.6;
}

.cancel {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
}

.confirm {
  border: 1px solid var(--color-primary);
  background: var(--color-primary);
  color: var(--color-surface);
}
</style>
