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
import { Lock } from '@lucide/vue'
import BaseModal from './BaseModal.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '비밀번호를 입력해 주세요' },
  description: { type: String, default: '' },
  submitLabel: { type: String, default: '확인' },
  // 되돌릴 수 없는 동작(삭제)일 때 확인 버튼을 빨갛게 한다.
  // 삭제와 수정이 똑같이 생긴 파란 확인 버튼이면 손이 먼저 나간다.
  danger: { type: Boolean, default: false },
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
  <!-- 시안의 비밀번호 모달은 폭 400px다(장소 상세 팝업 440px보다 좁다).
       initial-focus로 입력란을 지정한다 — 직접 focus()를 부르면 BaseModal의
       nextTick 포커스와 경합이 나서 패널이 포커스를 도로 가져간다. -->
  <BaseModal
    :open="open"
    :label="title"
    :max-width="400"
    initial-focus="input[type='password']"
    @close="emit('close')"
  >
    <div class="content">
      <!-- 자물쇠는 "왜 막혔는지"를 글자보다 빨리 알린다.
           의미는 아래 제목이 다 말하므로 아이콘 자체는 장식이다(aria-hidden). -->
      <div class="icon-badge" aria-hidden="true">
        <Lock :size="24" :stroke-width="2.5" />
      </div>

      <h2 class="title tight">{{ title }}</h2>
      <p v-if="description" class="description">{{ description }}</p>

      <!-- @submit.prevent — Enter로 제출되게 하되 페이지가 새로고침되지 않게 한다 -->
      <form @submit.prevent="onSubmit">
        <!-- 라벨을 화면에서 감춘다. 제목이 이미 "비밀번호를 입력해 주세요"라
             바로 아래 "비밀번호" 라벨은 같은 말을 두 번 하는 꼴이다.
             스크린리더에는 입력란의 이름이 필요하므로 지우지는 않는다. -->
        <label class="sr-only" for="post-password">비밀번호</label>
        <input
          id="post-password"
          v-model="password"
          type="password"
          class="input"
          autocomplete="off"
          :disabled="loading"
        />

        <!-- 🔴 403은 모달 안에 띄운다(401이 아니다 — 백엔드 규약).
             모달을 닫고 화면 어딘가에 띄우면 사용자가 비밀번호를 다시 입력하러
             돌아와야 한다. -->
        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

        <div class="actions">
          <button type="button" class="button cancel" :disabled="loading" @click="emit('close')">
            취소
          </button>
          <button
            type="submit"
            class="button confirm"
            :class="{ danger }"
            :disabled="!password || loading"
          >
            {{ loading ? '확인 중…' : submitLabel }}
          </button>
        </div>
      </form>
    </div>
  </BaseModal>
</template>

<style scoped>
.content {
  padding: 32px 30px 26px;
}

.icon-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 18px;
  border-radius: var(--radius-card);
  background: var(--color-primary-weak);
  color: var(--color-primary);
}

.title {
  /* 닫기 버튼과 겹치지 않게 오른쪽을 비워 둔다. */
  margin: 0 var(--space-4) 0 0;
  color: var(--color-ink);
  font-size: 21px;
  font-weight: 800;
}

.description {
  margin: var(--space-2) 0 20px;
  color: var(--color-text-muted);
  font-size: 14.5px;
  font-weight: 500;
  line-height: 1.6;
}

.input {
  width: 100%;
  padding: 15px 18px;
  border: none;
  border-radius: var(--radius-input);
  background: var(--color-input-bg);
  color: var(--color-ink);
  font: inherit;
  font-size: 16px;
  /* 시안의 마스킹 점은 널찍하게 벌어져 있다. */
  letter-spacing: 0.35em;
}

.input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.input:disabled {
  color: var(--color-text-faint);
}

.error {
  margin: var(--space-2) 0 0;
  color: var(--color-danger);
  font-size: 14px;
  font-weight: 500;
}

.actions {
  display: flex;
  gap: 9px;
  margin-top: 20px;
}

/* 취소와 확인이 같은 폭으로 나뉜다. 시안의 모달 버튼은 알약이 아니라 넓은 블록이다. */
.button {
  flex: 1;
  padding: 15px;
  border: none;
  border-radius: var(--radius-input);
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.button:disabled {
  cursor: default;
}

.cancel {
  background: var(--color-input-bg);
  color: var(--color-text-weak);
}

.cancel:hover:not(:disabled) {
  background: var(--color-border);
  color: var(--color-ink);
}

.confirm {
  background: var(--color-primary);
  color: #fff;
}

.confirm:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.confirm.danger {
  background: var(--color-danger);
}

.confirm.danger:hover:not(:disabled) {
  /* --color-danger의 진한 변형 토큰이 없다. 살짝 가라앉히는 정도로 둔다. */
  opacity: 0.9;
}

.confirm:disabled {
  background: var(--color-border);
  color: var(--color-text-faint);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
