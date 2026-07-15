<script setup>
// 게시글 입력 폼 — 작성과 수정이 함께 쓴다
//
// 🔴 비밀번호 칸은 작성할 때만 뜬다(withPassword).
// 수정은 8단계 상세 화면의 모달에서 이미 비밀번호를 확인했고,
// 확인된 값이 postEditPermit 스토어에 담겨 있다. 두 번 물을 이유가 없다.
// 애초에 응답에 password가 오지 않으므로 기존 비밀번호를 폼에 채울 수도 없다.
//
// 🔴 비밀번호는 평문으로 다룬다. 해싱하지 않는다 —
// 과제 의뢰서에 명시된 의도된 교육용 설계다. 여기서 "개선"하지 말 것.
//
// 🔴 이 컴포넌트는 API를 모른다. submit을 쏠 뿐이고
// 실제 호출(POST/PUT)과 403 분기는 쓰는 쪽(뷰)이 한다.
import { computed, ref, watch } from 'vue'

const props = defineProps({
  // 수정일 때 기존 값을 채워 넣는다. 작성일 때는 빈 문자열.
  initialTitle: { type: String, default: '' },
  initialContent: { type: String, default: '' },
  // 작성=true, 수정=false
  withPassword: { type: Boolean, default: false },
  submitLabel: { type: String, default: '저장' },
  // 요청 중 중복 제출을 막는다
  loading: { type: Boolean, default: false },
  // 🔴 이미 한국어로 변환된 문자열을 받는다. 에러 객체가 아니다.
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])

const title = ref(props.initialTitle)
const content = ref(props.initialContent)
const password = ref('')

// 🔴 수정 화면은 글을 비동기로 받아온다. 즉 이 컴포넌트가 마운트될 때는
// initialTitle이 아직 빈 문자열이고, 나중에 채워진다.
// 이 watch가 없으면 폼이 영영 비어 있어 저장하는 순간 글이 지워진다.
watch(
  () => [props.initialTitle, props.initialContent],
  ([nextTitle, nextContent]) => {
    title.value = nextTitle
    content.value = nextContent
  },
)

// 제목·내용은 필수. 비밀번호는 작성일 때만 필수.
// 공백만 넣고 저장하는 걸 막으려고 trim으로 본다.
const canSubmit = computed(() => {
  if (props.loading) return false
  if (!title.value.trim() || !content.value.trim()) return false
  if (props.withPassword && !password.value) return false
  return true
})

function onSubmit() {
  if (!canSubmit.value) return

  emit('submit', {
    title: title.value.trim(),
    content: content.value.trim(),
    // 수정일 때는 빈 문자열. 쓰는 쪽이 스토어의 비밀번호를 대신 넣는다.
    password: props.withPassword ? password.value : '',
  })
}
</script>

<template>
  <!-- @submit.prevent — Enter로 제출되게 하되 페이지가 새로고침되지 않게 한다 -->
  <form class="form" @submit.prevent="onSubmit">
    <label class="label" for="post-title">제목</label>
    <input
      id="post-title"
      v-model="title"
      type="text"
      class="input"
      :disabled="loading"
      maxlength="100"
    />

    <label class="label" for="post-content">내용</label>
    <textarea
      id="post-content"
      v-model="content"
      class="input textarea"
      rows="12"
      :disabled="loading"
    />

    <!-- 작성할 때만. 수정은 이미 확인했다. -->
    <template v-if="withPassword">
      <label class="label" for="post-password">비밀번호</label>
      <input
        id="post-password"
        v-model="password"
        type="password"
        class="input"
        autocomplete="off"
        :disabled="loading"
      />
      <p class="hint">수정·삭제할 때 필요합니다. 잊지 마세요.</p>
    </template>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <div class="actions">
      <button type="button" class="button cancel" :disabled="loading" @click="emit('cancel')">
        취소
      </button>
      <button type="submit" class="button confirm" :disabled="!canSubmit">
        {{ loading ? '저장 중…' : submitLabel }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.form {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.label {
  display: block;
  margin-bottom: var(--space-1);
  font-size: 14px;
}

.label:not(:first-child) {
  margin-top: var(--space-3);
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

.textarea {
  /* 세로로만 늘리게 한다. 가로로 늘리면 폼이 깨진다. */
  resize: vertical;
  line-height: 1.6;
}

.hint {
  margin: var(--space-1) 0 0;
  color: var(--color-text-weak);
  font-size: 13px;
}

.error {
  margin: var(--space-3) 0 0;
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
