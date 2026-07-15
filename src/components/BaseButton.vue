<script setup>
// 버튼 — filled / ghost / danger
//
// 시안의 버튼은 라운드 12px에 굵은 글씨가 기본이다. 화면마다 button 스타일을
// 복붙하면 라운드와 높이가 조금씩 어긋나므로 여기 한 곳에 모은다.
//
// 🔴 to를 주면 router-link로, 아니면 button으로 그린다.
// "글쓰기"처럼 생김새는 버튼인데 실제로는 이동인 것들이 많다. 이걸 지원하지 않으면
// 각 트랙이 router-link에 버튼 스타일을 따로 복사하게 되고, 그 순간 계약이 갈라진다.
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps({
  variant: {
    type: String,
    default: 'filled',
    validator: (value) => ['filled', 'ghost', 'danger'].includes(value),
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg'].includes(value),
  },
  // 있으면 router-link로 렌더링한다. RouterLink의 to와 같은 값.
  to: { type: [String, Object], default: null },
  disabled: { type: Boolean, default: false },
  // 부모 폭을 꽉 채운다. 폼 하단 버튼에 쓴다.
  block: { type: Boolean, default: false },
  // to가 없을 때만 의미가 있다. 폼 안에서 기본값 submit이 되는 사고를 막으려고
  // 명시적으로 button을 기본으로 둔다.
  type: { type: String, default: 'button' },
})

const isLink = computed(() => props.to !== null && !props.disabled)
const tag = computed(() => (isLink.value ? RouterLink : 'button'))

// 링크에 type/disabled를, 버튼에 to를 넘기면 DOM 경고가 난다. 태그별로 갈라 준다.
const attrs = computed(() =>
  isLink.value ? { to: props.to } : { type: props.type, disabled: props.disabled },
)
</script>

<template>
  <component
    :is="tag"
    v-bind="attrs"
    class="btn"
    :class="[`variant-${variant}`, `size-${size}`, { block }]"
  >
    <slot />
  </component>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: none;
  border-radius: var(--radius-btn);
  font: inherit;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.block {
  width: 100%;
}

.size-sm {
  height: 36px;
  padding: 0 var(--space-3);
  font-size: 16px;
}

.size-md {
  height: 44px;
  padding: 0 var(--space-4);
  font-size: 17px;
}

.size-lg {
  height: 54px;
  padding: 0 var(--space-5);
  font-size: 19px;
}

.variant-filled {
  background: var(--color-primary);
  color: #fff;
}

.variant-filled:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.variant-ghost {
  background: var(--color-fill);
  color: var(--color-text-weak);
}

.variant-ghost:hover:not(:disabled) {
  background: var(--color-border);
  color: var(--color-text);
}

.variant-danger {
  background: var(--color-danger-weak);
  color: var(--color-danger);
}

.variant-danger:hover:not(:disabled) {
  background: var(--color-danger);
  color: #fff;
}

.btn:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.btn:disabled {
  background: var(--color-border);
  color: var(--color-text-faint);
  cursor: default;
}
</style>
