<script setup>
// 게시글 작성 화면
// 담당 범위: 폼을 띄우고 createPost를 호출한다. 폼 자체는 PostForm이 갖는다.
//
// 🔴 비밀번호는 평문으로 보낸다. 해싱하지 않는다 —
// 과제 의뢰서에 명시된 의도된 교육용 설계다.
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createPost } from '../api/posts'
import { toErrorMessage } from '../api/errorMessage'
import PostForm from '../components/PostForm.vue'

const router = useRouter()

const submitting = ref(false)
// 🔴 폼에 넘기는 건 한국어 문자열이다. 에러 객체가 아니다.
const errorMessage = ref('')

async function onSubmit({ title, content, district, password }) {
  submitting.value = true
  errorMessage.value = ''

  try {
    // 🔴 district는 백엔드 필수 항목이다. 빼고 보내면 422다.
    // 폼이 빈 값으로는 제출을 막으므로(PostForm의 canSubmit) 여기까지 왔다면 값이 있다.
    // 응답은 { message, post_id }다. 방금 쓴 글로 바로 보내준다.
    const { post_id } = await createPost({ title, content, district, password })
    router.push(`/posts/${post_id}`)
  } catch (err) {
    errorMessage.value = toErrorMessage(err)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <!-- .page가 .container 바깥에 있는 이유는 PostListView의 주석 참고
       (폭 제한 안쪽에 배경을 주면 흰 기둥이 된다). -->
  <div class="page">
    <div class="container">
      <h1 class="title tight">글쓰기</h1>
      <p class="subtitle">작성 후 수정·삭제하려면 비밀번호가 필요해요. 잊지 않게 기억해 두세요!</p>

      <PostForm
        with-password
        submit-label="등록하기"
        :loading="submitting"
        :error-message="errorMessage"
        @submit="onSubmit"
        @cancel="router.push('/posts')"
      />
    </div>
  </div>
</template>

<style scoped>
/* 시안의 작성 화면은 흰 배경이다. 회색 필 입력창(PostForm)이 배경에 녹지 않으려면
   이 흰 바탕이 반드시 있어야 한다. */
.page {
  min-height: 100%;
  background: var(--color-surface);
}

.title {
  margin: 0 0 4px;
  color: var(--color-ink);
  font-size: 28px;
  font-weight: 800;
}

/* 🔴 제목·설명을 키우면 아래 폼의 버튼이 접힌 화면 밖으로 밀린다.
   작성 화면은 "스크롤 없이 등록하기가 보이는 것"을 우선한다. */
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
