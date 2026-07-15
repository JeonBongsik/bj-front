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

async function onSubmit({ title, content, password }) {
  submitting.value = true
  errorMessage.value = ''

  try {
    // 응답은 { message, post_id }다. 방금 쓴 글로 바로 보내준다.
    const { post_id } = await createPost({ title, content, password })
    router.push(`/posts/${post_id}`)
  } catch (err) {
    errorMessage.value = toErrorMessage(err)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container">
    <h1 class="title">게시글 작성</h1>

    <PostForm
      with-password
      submit-label="등록"
      :loading="submitting"
      :error-message="errorMessage"
      @submit="onSubmit"
      @cancel="router.push('/posts')"
    />
  </div>
</template>

<style scoped>
.title {
  margin: 0 0 var(--space-3);
  font-size: 24px;
}
</style>
