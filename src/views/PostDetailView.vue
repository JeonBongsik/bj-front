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
import { formatDateTime } from '../utils/postTime'
import { ChevronLeft } from '@lucide/vue'
import { getDistrictTone } from '../constants/districts'
import { useAsync } from '../composables/useAsync'
import { usePostEditPermitStore } from '../stores/postEditPermit'
import AsyncState from '../components/AsyncState.vue'
import BaseBadge from '../components/BaseBadge.vue'
import PasswordModal from '../components/PasswordModal.vue'

const route = useRoute()
const router = useRouter()
const permit = usePostEditPermitStore()

const { data: post, loading, error, run: load } = useAsync(fetchPost, null)

// 없는 글(404)은 다시 시도해도 없다. 재시도 버튼을 숨긴다.
const retryable = computed(() => !isNotFound(error.value))

const date = computed(() => (post.value ? formatDateTime(post.value.createdAt) : ''))
const tone = computed(() => getDistrictTone(post.value?.district))
const viewCount = computed(() => post.value?.viewCount.toLocaleString('ko-KR') ?? '')

// 모달 상태. null이면 닫힘, 'edit' | 'delete'면 그 용도로 열림.
const mode = ref(null)
const submitting = ref(false)
// 🔴 모달에 넘기는 건 한국어 문자열이다. 에러 객체가 아니다.
const submitError = ref('')

// 제목은 시안대로 두 경우 모두 "비밀번호를 입력해 주세요"다.
// 무엇을 하려는 참인지는 아래 안내문과 버튼 라벨이 말한다.
const modalDescription = computed(() =>
  mode.value === 'delete'
    ? '삭제하면 되돌릴 수 없어요. 글 쓸 때 정한 수정용 비밀번호를 입력해 주세요.'
    : '글 쓸 때 정한 수정용 비밀번호가 맞아야 수정·삭제할 수 있어요.',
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
    //
    // 🔴 district도 반드시 실어야 한다. 백엔드 PostUpdate가 필수로 요구해서,
    // 빼면 이 확인용 PUT이 422로 죽어 수정 버튼 자체가 동작하지 않는다.
    // normalize를 거친 값이라 항상 문자열이고, 기존 값 그대로라 수정되지 않는다.
    await updatePost(route.params.id, {
      title: post.value.title,
      content: post.value.content,
      district: post.value.district,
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
  <!-- .page가 .container 바깥에 있는 이유는 PostListView의 주석 참고
       (폭 제한 안쪽에 배경을 주면 흰 기둥이 된다). -->
  <div class="page">
    <div class="container">
      <AsyncState
        :loading="loading"
        :error="error"
        :retryable="retryable"
        @retry="load(route.params.id)"
      >
        <article v-if="post" class="post">
          <!-- 🔴 여기 있던 브레드크럼(홈 · 수다방)을 이 링크가 대신한다.
               둘 다 두면 같은 자리에서 같은 일(목록으로 돌아가기)을 두 번 말하게 된다.
               브레드크럼은 "지금 어디에 있는지"를 알려주지만, 이 화면에서 사람이 실제로
               하려는 건 "목록으로 돌아가기" 하나다. 그걸 직접 말하는 쪽이 낫다. -->
          <RouterLink to="/posts" class="back-link">
            <ChevronLeft :size="17" :stroke-width="2.5" aria-hidden="true" />
            목록으로
          </RouterLink>

          <div class="badge-row">
            <BaseBadge :tone="tone">{{ post.district }}</BaseBadge>
          </div>

          <h1 class="title tight">{{ post.title }}</h1>

          <div class="meta">
            <span>익명</span>
            <span aria-hidden="true">·</span>
            <span>{{ date }}</span>
            <span aria-hidden="true">·</span>
            <span>조회 {{ viewCount }}</span>
          </div>

          <!-- 🔴 white-space: pre-line이 없으면 본문의 \n이 무시되어 한 덩어리로 뭉친다 -->
          <div class="content">{{ post.content }}</div>

          <!-- '목록으로'는 상단으로 올라갔다. 여기 남은 건 이 글에 대한 행동뿐이라
               오른쪽 정렬 하나로 충분하다(space-between이 필요 없다). -->
          <div class="actions">
            <button type="button" class="button edit" @click="openModal('edit')">수정</button>
            <button type="button" class="button delete" @click="openModal('delete')">삭제</button>
          </div>
        </article>
      </AsyncState>

      <PasswordModal
        :open="mode !== null"
        :description="modalDescription"
        :submit-label="modalSubmitLabel"
        :danger="mode === 'delete'"
        :loading="submitting"
        :error-message="submitError"
        @submit="onSubmit"
        @close="closeModal"
      />
    </div>
  </div>
</template>

<style scoped>
/* 시안의 상세는 흰 화면이다. .page가 .container 바깥에서 배경을 깐다
   (자세한 이유는 PostListView의 같은 주석 참고). */
.page {
  min-height: 100%;
  background: var(--color-surface);
}

/* 시안의 상세는 본문 폭을 820px로 묶는다. 컨테이너(1180px)를 다 쓰면
   한 줄이 너무 길어져 눈이 다음 줄 첫머리를 못 찾는다. */
.post {
  max-width: 820px;
  margin: 0 auto;
}

/* 상단 왼쪽의 '목록으로'. 이 화면에서 가장 자주 누르는 곳이라 포인트 컬러를 쓴다.
   🔴 배경 없는 파란 글씨다. 여기에 파란 filled 버튼을 두면 화면에서 제일 강한 요소가
   '뒤로 가기'가 되어, 정작 읽어야 할 제목보다 먼저 눈에 들어온다.
   음수 마진은 아이콘의 좌측 여백만큼 되밀어, 글자 왼쪽 끝이 아래 제목과 정확히 맞게 한다. */
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: -4px;
  padding: 4px 6px 4px 2px;
  border-radius: var(--radius-md);
  color: var(--color-primary);
  font-size: 16px;
  font-weight: 700;
  text-decoration: none;
  transition:
    background var(--transition),
    color var(--transition);
}

.back-link:hover {
  background: var(--color-primary-weak);
  color: var(--color-primary-hover);
}

.back-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.badge-row {
  margin: 14px 0 12px;
}

.title {
  margin: 0;
  color: var(--color-ink);
  font-size: 36px;
  font-weight: 800;
  line-height: 1.35;
  /* 한글은 단어 중간에서 끊기면 읽기 나쁘다. 다만 URL처럼 긴 토큰은 넘치느니 끊는다. */
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: 14px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-faint);
  font-size: 16px;
  font-weight: 500;
}

/* 🔴 본문에 \n이 들어 있다. pre-line이 없으면 줄바꿈이 사라진다. */
.content {
  /* 본문이 메타 밑선에 딱 붙지 않게 숨을 틔운다. */
  padding-top: var(--space-4);
  padding-bottom: 30px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 19px;
  line-height: 1.9;
  white-space: pre-line;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: 22px;
}

/* BaseButton을 안 쓰는 이유: 시안의 상세 하단 버튼은 높이 44px 고정이 아니라
   11px 20px 패딩에 라운드 12px이다. BaseButton의 size 셋 중 어느 것도 이 치수가
   아니라 여기서 직접 그린다. */
.button {
  padding: 11px 20px;
  border: none;
  border-radius: var(--radius-btn);
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.edit {
  background: var(--color-input-bg);
  color: var(--color-text-weak);
}

.edit:hover {
  background: var(--color-border);
  color: var(--color-ink);
}

.delete {
  background: var(--color-danger-weak);
  color: var(--color-danger);
}

.delete:hover {
  background: var(--color-danger);
  color: #fff;
}

@media (max-width: 640px) {
  .title {
    font-size: 30px;
  }

  .content {
    font-size: 18px;
    line-height: 1.8;
  }
}
</style>
