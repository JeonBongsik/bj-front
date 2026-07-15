<script setup>
// 게시글 상세 화면
// 담당 범위: 제목·본문 표시 + 수정/삭제 시 비밀번호 확인
//
// 이 앱의 유일한 권한 확인 지점이다. 로그인이 없으므로
// "입력한 비밀번호가 글의 비밀번호와 같은가"만으로 권한이 정해진다.
// 🔴 비밀번호는 평문이다. 비교는 백엔드가 하고 응답에 password는 오지 않는다.
//    해싱을 추가하지 말 것 — 과제에 명시된 의도된 설계다.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { deletePost, fetchPost, updatePost } from '../api/posts'
import { isNotFound, toErrorMessage } from '../api/errorMessage'
import { formatDate } from '../utils/formatDate'
import { useAsync } from '../composables/useAsync'
import { usePostEditPermitStore } from '../stores/postEditPermit'
import AsyncState from '../components/AsyncState.vue'
import PasswordModal from '../components/PasswordModal.vue'

const route = useRoute()
const router = useRouter()
const permit = usePostEditPermitStore()

const { data: post, loading, error, run: load } = useAsync(fetchPost, null)

// 없는 글(404)은 다시 시도해도 없다. 재시도 버튼을 숨긴다.
const retryable = computed(() => !isNotFound(error.value))

const date = computed(() => (post.value ? formatDate(post.value.createdAt) : ''))

// 모달 상태. null이면 닫힘, 'edit' | 'delete'면 그 용도로 열림.
const mode = ref(null)
const submitting = ref(false)
// 🔴 모달에 넘기는 건 한국어 문자열이다. 에러 객체가 아니다.
const submitError = ref('')

const modalTitle = computed(() => (mode.value === 'delete' ? '게시글 삭제' : '게시글 수정'))
const modalDescription = computed(() =>
  mode.value === 'delete'
    ? '삭제하면 되돌릴 수 없습니다. 작성 시 입력한 비밀번호를 입력해 주세요.'
    : '작성 시 입력한 비밀번호를 입력해 주세요.',
)
const modalSubmitLabel = computed(() => (mode.value === 'delete' ? '삭제' : '확인'))

function openModal(next) {
  mode.value = next
  submitError.value = ''
}

function closeModal() {
  mode.value = null
  submitError.value = ''
}

async function onSubmit(password) {
  submitting.value = true
  submitError.value = ''

  try {
    if (mode.value === 'delete') {
      await deletePost(route.params.id, password)
      // 지운 글의 상세로 돌아갈 수 없으므로 목록으로 보낸다.
      router.push('/posts')
      return
    }

    // 🔴 비밀번호 확인 전용 API가 없다(PUT과 DELETE뿐).
    // 그래서 기존 제목·내용을 그대로 담아 PUT을 보내 비밀번호만 검증한다.
    // 내용이 바뀌지 않으므로 무해하고, 틀린 비밀번호를 편집 시작 전에 알려준다.
    await updatePost(route.params.id, {
      title: post.value.title,
      content: post.value.content,
      password,
    })

    // 확인된 비밀번호를 편집 화면에 넘긴다. 두 번 묻지 않는다.
    permit.grant(route.params.id, password)
    router.push(`/posts/${route.params.id}/edit`)
  } catch (err) {
    // 403이면 여기로 온다. 모달을 닫지 않고 안에 띄운다 —
    // 닫으면 사용자가 비밀번호를 다시 입력하러 돌아와야 한다.
    submitError.value = toErrorMessage(err)
  } finally {
    submitting.value = false
  }
}

// 🔴 route.params.id를 watch해야 하는 이유:
// /posts/3에서 /posts/4로 이동해도 같은 PostDetailView 인스턴스가 재사용된다(setup은 한 번만 실행).
// 마지막 줄에서 load(route.params.id)를 한 번만 부르면 3번 글이 화면에 남은 채 갱신되지 않고,
// 그 상태에서 "수정 확인"을 누르면 updatePost(4, { title: 3번 제목, ... })가 나가
// 화면에 보이지도 않는 4번 글이 3번 글 내용으로 덮어써진다. immediate: true로 최초 로드도 겸한다.
watch(
  () => route.params.id,
  (id) => {
    // 글이 바뀌면 열려 있던 모달(수정/삭제)도 함께 닫는다.
    // 안 닫으면 3번 글의 삭제 모달이 열린 채 4번 글로 화면이 바뀔 수 있다.
    mode.value = null
    submitError.value = ''
    load(id)
  },
  { immediate: true },
)
</script>

<template>
  <div class="container">
    <AsyncState :loading="loading" :error="error" :retryable="retryable" @retry="load(route.params.id)">
      <article v-if="post">
        <h1 class="title">{{ post.title }}</h1>
        <p class="date">{{ date }}</p>

        <!-- 🔴 white-space: pre-line이 없으면 본문의 \n이 무시되어 한 덩어리로 뭉친다 -->
        <div class="content">{{ post.content }}</div>

        <div class="actions">
          <RouterLink to="/posts" class="button back">목록</RouterLink>
          <button type="button" class="button edit" @click="openModal('edit')">수정</button>
          <button type="button" class="button delete" @click="openModal('delete')">삭제</button>
        </div>
      </article>
    </AsyncState>

    <PasswordModal
      :open="mode !== null"
      :title="modalTitle"
      :description="modalDescription"
      :submit-label="modalSubmitLabel"
      :loading="submitting"
      :error-message="submitError"
      @submit="onSubmit"
      @close="closeModal"
    />
  </div>
</template>

<style scoped>
.title {
  margin: 0;
  font-size: 24px;
  line-height: 1.4;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.date {
  margin: var(--space-2) 0 0;
  color: var(--color-text-weak);
  font-size: 14px;
}

/* 🔴 본문에 \n이 들어 있다. pre-line이 없으면 줄바꿈이 사라진다. */
.content {
  margin-top: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  white-space: pre-line;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.button {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.back {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  /* 목록 버튼만 왼쪽에 두고 수정/삭제는 오른쪽으로 민다 */
  margin-right: auto;
}

.edit {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
}

.delete {
  border: 1px solid var(--color-danger);
  background: var(--color-surface);
  color: var(--color-danger);
}

.button:hover {
  opacity: 0.85;
}
</style>
