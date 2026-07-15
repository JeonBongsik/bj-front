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

// 🔴 목업 썸네일은 TourAPI 실제 URL이라 죽어 있을 수 있다. 깨지면 대표 이미지를 통째로 뺀다.
// 상세의 이미지는 300px짜리라, 깨진 아이콘이 뜨면 리스트보다 훨씬 눈에 띈다.
const imageFailed = ref(false)
const hasImage = computed(() => Boolean(post.value?.thumbnail) && !imageFailed.value)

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
    // district는 일부러 넘기지 않는다. 목업의 mockUpdatePost는 district가 undefined면
    // 기존 값을 유지하므로, 확인용 PUT이 지역을 지우지 않는다.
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
    // 앞 글의 이미지가 깨졌다는 이유로 새 글의 사진이 가려지면 안 된다.
    imageFailed.value = false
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
          <nav class="breadcrumb" aria-label="현재 위치">
            <RouterLink to="/" class="crumb">홈</RouterLink>
            <span aria-hidden="true">·</span>
            <RouterLink to="/posts" class="crumb">수다방</RouterLink>
          </nav>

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

          <!-- 대표 이미지는 있는 글에만 있다. 없으면 자리를 만들지 않는다 —
               상세에서 플레이스홀더 300px는 화면만 잡아먹는다. -->
          <img
            v-if="hasImage"
            :src="post.thumbnail"
            alt=""
            class="cover"
            @error="imageFailed = true"
          />

          <!-- 🔴 white-space: pre-line이 없으면 본문의 \n이 무시되어 한 덩어리로 뭉친다 -->
          <div class="content">{{ post.content }}</div>

          <div class="actions">
            <RouterLink to="/posts" class="button back">← 목록으로</RouterLink>
            <div class="actions-right">
              <button type="button" class="button edit" @click="openModal('edit')">수정</button>
              <button type="button" class="button delete" @click="openModal('delete')">삭제</button>
            </div>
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

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-faint);
  font-size: 14px;
  font-weight: 600;
}

.crumb {
  color: inherit;
  text-decoration: none;
}

.crumb:hover {
  color: var(--color-text-weak);
}

.crumb:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

.badge-row {
  margin: 14px 0 12px;
}

.title {
  margin: 0;
  color: var(--color-ink);
  font-size: 34px;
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
  font-size: 15px;
  font-weight: 500;
}

.cover {
  display: block;
  width: 100%;
  height: 300px;
  margin: var(--space-4) 0;
  border-radius: 18px;
  object-fit: cover;
  background: var(--color-border);
}

/* 🔴 본문에 \n이 들어 있다. pre-line이 없으면 줄바꿈이 사라진다. */
.content {
  padding-bottom: 30px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 18px;
  line-height: 1.9;
  white-space: pre-line;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

/* 대표 이미지가 없는 글은 메타 밑선에 본문이 딱 붙는다. 그때만 숨을 틔운다.
   🔴 .cover에는 이미 margin이 있으므로 이미지가 있는 글에까지 이 여백을 주면
   24px가 두 번 들어가 본문이 혼자 멀어진다. 인접 형제(+)로 "메타 바로 다음"일 때만 잡는다. */
.meta + .content {
  padding-top: var(--space-4);
}

.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: 22px;
}

.actions-right {
  display: flex;
  gap: var(--space-2);
}

/* BaseButton을 안 쓰는 이유: 시안의 상세 하단 버튼은 높이 44px 고정이 아니라
   11px 20px 패딩에 라운드 12px이고, "← 목록으로"는 링크다. BaseButton의
   size 셋 중 어느 것도 이 치수가 아니라 여기서 직접 그린다. */
.button {
  padding: 11px 20px;
  border: none;
  border-radius: var(--radius-btn);
  font: inherit;
  font-size: 15px;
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

.back,
.edit {
  background: var(--color-input-bg);
  color: var(--color-text-weak);
}

.back:hover,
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
    font-size: 28px;
  }

  .cover {
    height: 200px;
  }

  .content {
    font-size: 17px;
    line-height: 1.8;
  }
}
</style>
