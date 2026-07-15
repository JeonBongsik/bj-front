<script setup>
// 페이지 버튼 — 상태 없이 받고 쏘기만 한다
//
// 현재 페이지를 쥐는 건 목록 화면의 일이다. 이 컴포넌트는
// "지금 몇 페이지인지"와 "총 몇 페이지인지"를 받아 그리고, 눌리면 change를 쏜다.
//
// 백엔드에 page/size 파라미터가 없어서 페이지네이션은 전부 클라이언트에서 한다.
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
})

defineEmits(['change'])

// 한 번에 보여줄 페이지 번호 수. 글이 늘어도 버튼이 화면을 넘지 않게 한다.
const WINDOW_SIZE = 5

// 현재 페이지를 가운데 두되, 양 끝에서는 창을 안쪽으로 민다.
// (1페이지에서 [-1, 0, 1, 2, 3]이 나오면 안 된다)
const pages = computed(() => {
  const half = Math.floor(WINDOW_SIZE / 2)
  let start = Math.max(1, props.currentPage - half)
  const end = Math.min(props.totalPages, start + WINDOW_SIZE - 1)
  // 끝에 붙었을 때 창이 짧아지지 않도록 시작점을 되민다.
  start = Math.max(1, end - WINDOW_SIZE + 1)

  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
})
</script>

<template>
  <!-- 페이지가 하나뿐이면 버튼을 그릴 이유가 없다 -->
  <nav v-if="totalPages > 1" class="pagination" aria-label="페이지">
    <button
      type="button"
      class="page"
      :disabled="currentPage === 1"
      @click="$emit('change', currentPage - 1)"
    >
      이전
    </button>

    <button
      v-for="page in pages"
      :key="page"
      type="button"
      class="page"
      :class="{ current: page === currentPage }"
      :aria-current="page === currentPage ? 'page' : undefined"
      @click="$emit('change', page)"
    >
      {{ page }}
    </button>

    <button
      type="button"
      class="page"
      :disabled="currentPage === totalPages"
      @click="$emit('change', currentPage + 1)"
    >
      다음
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  justify-content: center;
  gap: var(--space-2);
  margin-top: var(--space-5);
}

/* 시안: 현재 페이지는 파랑 filled, 나머지는 회색 필. 테두리는 쓰지 않는다. */
.page {
  min-width: 40px;
  height: 40px;
  padding: 0 var(--space-2);
  border: none;
  border-radius: var(--radius-btn);
  background: var(--color-fill);
  color: var(--color-text-weak);
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.page:hover:not(:disabled):not(.current) {
  background: var(--color-border);
  color: var(--color-ink);
}

.page:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.page:disabled {
  color: var(--color-text-faint);
  cursor: default;
}

.page.current {
  background: var(--color-primary);
  color: #fff;
}
</style>
