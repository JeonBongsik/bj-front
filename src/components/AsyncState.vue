<script setup>
// 비동기 4상태 래퍼 — 로딩 / 에러 / 빈 상태 / 내용
//
// 모든 화면이 같은 v-if 사다리를 복붙하지 않도록 분기를 여기 한 곳에 흡수한다.
// 뷰는 상태를 넘기기만 하고 분기를 쓰지 않으므로 순서를 틀릴 수 없다.
import { computed } from 'vue'
import { toErrorMessage } from '../api/errorMessage'

const props = defineProps({
  loading: { type: Boolean, default: false },
  // AxiosError 객체를 그대로 받는다. 문자열이 아니다.
  // Vue의 Object 검사는 typeof val === 'object'라 Error 인스턴스도 통과한다.
  error: { type: Object, default: null },
  // 뷰가 items.length === 0을 계산해 넘긴다.
  empty: { type: Boolean, default: false },
  emptyText: { type: String, default: '표시할 내용이 없습니다.' },
  // 404처럼 재시도가 무의미한 경우 false를 넘겨 버튼을 숨긴다.
  retryable: { type: Boolean, default: true },
})

defineEmits(['retry'])

const errorMessage = computed(() => toErrorMessage(props.error))
</script>

<template>
  <!-- 🔴 분기 순서: loading → error → empty → 내용
       error가 empty보다 반드시 먼저다. 요청이 실패하면 배열은 빈 채로 남으므로
       순서가 뒤집히면 에러가 "내용 없음"으로 둔갑해 조용히 숨는다. -->
  <div v-if="loading" class="state" role="status">
    <div class="spinner" />
    <p class="state-text">불러오는 중…</p>
  </div>

  <div v-else-if="error" class="state" role="alert">
    <p class="error-text">{{ errorMessage }}</p>
    <button v-if="retryable" type="button" class="retry" @click="$emit('retry')">다시 시도</button>
  </div>

  <div v-else-if="empty" class="state">
    <slot name="empty">
      <p class="state-text">{{ emptyText }}</p>
    </slot>
  </div>

  <slot v-else />
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-5) var(--space-3);
  text-align: center;
}

/* 순수 CSS 스피너 — 라이브러리 없음 */
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.state-text {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 15px;
}

.error-text {
  margin: 0;
  color: var(--color-danger);
  font-size: 15px;
  font-weight: 500;
}

/* BaseButton의 ghost 변형과 같은 모양이지만 여기서 직접 그린다.
   AsyncState는 모든 화면이 까는 잎사귀 래퍼라 다른 컴포넌트에 기대지 않게 둔다.
   BaseButton의 ghost 스타일을 바꾸면 여기도 같이 맞춰야 한다. */
.retry {
  height: 40px;
  padding: 0 var(--space-4);
  border: none;
  border-radius: var(--radius-btn);
  background: var(--color-fill);
  color: var(--color-text-weak);
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.retry:hover {
  background: var(--color-border);
  color: var(--color-ink);
}

.retry:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* 움직임을 줄이도록 설정한 사용자에게는 회전을 멈춘다. */
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
