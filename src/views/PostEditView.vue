<script setup>
// 게시글 수정 화면
// 담당 범위: 허가 확인 → 기존 글 로드 → PostForm 재사용 → updatePost 호출
//
// 🔴 이 화면은 비밀번호를 묻지 않는다.
// 8단계 상세 화면의 모달에서 이미 확인했고, 그 값이 postEditPermit 스토어에 있다.
// 응답에 password가 오지 않으므로 애초에 폼에 채울 수도 없다.
//
// 🔴 스토어는 새로고침하면 비워진다. 그게 맞다.
// 허가 없이 이 화면이 열렸다면(주소 직접 입력·새로고침·북마크) 상세로 돌려보내
// 비밀번호를 다시 받게 한다. 그 처리가 아래 permittedPassword 분기다.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchPost, updatePost } from '../api/posts'
import { isNotFound, toErrorMessage } from '../api/errorMessage'
import { useAsync } from '../composables/useAsync'
import { usePostEditPermitStore } from '../stores/postEditPermit'
import AsyncState from '../components/AsyncState.vue'
import PostForm from '../components/PostForm.vue'

const route = useRoute()
const router = useRouter()
const permit = usePostEditPermitStore()

// 🔴 computed로 둬야 한다. route.params.id를 한 번만 꺼내 상수로 두면
// /posts/1/edit → /posts/2/edit처럼 같은 화면 인스턴스가 재사용되는 이동에서
// postId가 여전히 1을 가리킨 채로 남는다. 아래 watch와 함께 써야 갱신된다.
const postId = computed(() => route.params.id)

// 🔴 consume은 setup 시점 한 번이 아니라 postId가 바뀔 때마다 다시 불러야 한다.
// 그렇지 않으면 1번 글의 허가(비밀번호)를 들고 있는 채로 2번 글 화면이 되어,
// 저장 시 updatePost(2, { ..., password: 1번의 비밀번호 })가 나가거나
// (더 나쁘게는) 화면이 안 바뀌어 1번 글이 2번 글 내용으로 덮어써진다.
const permittedPassword = ref('')
const hasPermit = computed(() => permittedPassword.value !== '')

const { data: post, loading, error, run: load } = useAsync(fetchPost, null)

// 없는 글(404)은 다시 시도해도 없다. 재시도 버튼을 숨긴다.
const retryable = computed(() => !isNotFound(error.value))

const submitting = ref(false)
// 🔴 폼에 넘기는 건 한국어 문자열이다. 에러 객체가 아니다.
const errorMessage = ref('')

const initialTitle = computed(() => post.value?.title ?? '')
const initialContent = computed(() => post.value?.content ?? '')
const initialDistrict = computed(() => post.value?.district ?? '')

async function onSubmit({ title, content, district }) {
  submitting.value = true
  errorMessage.value = ''

  try {
    // 폼이 준 password는 빈 문자열이다(withPassword를 켜지 않았으므로).
    // 스토어에서 꺼낸, 이미 확인된 비밀번호를 대신 넣는다.
    await updatePost(postId.value, {
      title,
      content,
      district,
      password: permittedPassword.value,
    })
    // 편집이 끝났으니 허가를 버린다. 들고 있을 이유가 없다.
    permit.clear()
    router.push(`/posts/${postId.value}`)
  } catch (err) {
    // 여기 403이 뜬다면 스토어의 비밀번호가 더 이상 맞지 않는 것이다
    // (예: 다른 탭에서 비밀번호를 바꿨거나 글이 지워졌거나).
    errorMessage.value = toErrorMessage(err)
  } finally {
    submitting.value = false
  }
}

function onCancel() {
  permit.clear()
  router.push(`/posts/${postId.value}`)
}

// 🔴 route.params.id를 watch해야 하는 이유(PostDetailView와 같은 함정):
// /posts/1/edit에서 /posts/2/edit로 이동해도 같은 PostEditView 인스턴스가 재사용된다(setup은 한 번만 실행).
// watch 없이 setup에서 한 번만 consume/load를 부르면 postId·permittedPassword·폼 내용이 1번 글에 고정된 채
// 화면 주소만 2번으로 바뀌고, 그 상태에서 저장하면 updatePost(1, ...)이 나가 엉뚱하게 1번 글이 덮어써진다.
// immediate: true로 최초 진입 시의 허가 확인도 겸한다.
watch(
  postId,
  (id) => {
    const password = permit.consume(id)
    permittedPassword.value = password

    if (password === '') {
      // 허가가 없으면 글을 불러올 것도 없다. 상세로 돌려보내 비밀번호를 다시 받는다.
      // replace를 쓰는 이유: 뒤로가기로 이 화면에 다시 오면 또 튕기는 루프가 된다.
      router.replace(`/posts/${id}`)
      return
    }

    load(id)
  },
  { immediate: true },
)
</script>

<template>
  <!-- 허가가 없으면 위에서 이미 상세로 돌려보냈다. 잠깐 스쳐 지나가는 프레임에
       빈 폼이 번쩍이지 않도록 아무것도 그리지 않는다. -->
  <div v-if="hasPermit" class="page">
    <div class="container">
      <h1 class="title tight">글 수정</h1>
      <p class="subtitle">비밀번호는 이미 확인했어요. 내용만 고치면 됩니다.</p>

      <AsyncState :loading="loading" :error="error" :retryable="retryable" @retry="load(postId)">
        <PostForm
          :initial-title="initialTitle"
          :initial-content="initialContent"
          :initial-district="initialDistrict"
          submit-label="수정하기"
          :loading="submitting"
          :error-message="errorMessage"
          @submit="onSubmit"
          @cancel="onCancel"
        />
      </AsyncState>
    </div>
  </div>
</template>

<style scoped>
/* 시안의 수정 화면은 흰 배경이다. 회색 필 입력창(PostForm)이 배경에 녹지 않으려면
   이 흰 바탕이 반드시 있어야 한다. */
.page {
  min-height: 100%;
  background: var(--color-surface);
}

/* 작성 화면(PostCreateView)과 같은 리듬을 쓴다. 두 화면은 같은 폼을 공유하므로
   한쪽만 헐거우면 버튼 위치가 화면마다 달라 보인다. */
.title {
  margin: 0 0 4px;
  color: var(--color-ink);
  font-size: 28px;
  font-weight: 800;
}

.subtitle {
  margin: 0 0 18px;
  color: var(--color-text-muted);
  font-size: 16px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .title {
    font-size: 26px;
  }
}
</style>
