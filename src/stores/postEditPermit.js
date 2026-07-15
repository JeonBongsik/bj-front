import { ref } from 'vue'
import { defineStore } from 'pinia'

// 확인된 비밀번호를 상세 화면 → 편집 화면으로 전달하는 스토어
//
// 왜 Pinia인가: 이건 정확히 "화면 간 공유 상태"다(프로젝트의 Pinia 사용 기준).
// 라우트 쿼리에 넣으면 비밀번호가 주소창에 남고, props로는 라우트를 건너 전달할 수 없다.
//
// 🔴 비밀번호는 평문이다. 해싱하지 않는다 —
// 과제 의뢰서에 명시된 의도된 교육용 설계다. 여기서 암호화를 "개선"하지 말 것.
//
// 🔴 새로고침하면 사라진다. 그게 맞다.
// 편집 화면이 permit 없이 열렸다면(직접 주소를 치거나 새로고침) 상세 화면으로 돌려보내
// 비밀번호를 다시 받아야 한다. 9단계의 PostEditView가 그 처리를 한다.
export const usePostEditPermitStore = defineStore('postEditPermit', () => {
  // 어느 글에 대한 허가인지. 라우트 파라미터가 문자열이므로 문자열로 보관한다.
  const postId = ref(null)
  const password = ref('')

  /**
   * 비밀번호 확인에 성공했을 때 허가를 발급한다.
   * @param {number|string} id 게시글 ID
   * @param {string} plainPassword 확인된 평문 비밀번호
   */
  function grant(id, plainPassword) {
    postId.value = String(id)
    password.value = plainPassword
  }

  /**
   * 허가를 꺼내 쓴다.
   * 🔴 다른 글의 허가로는 꺼내지지 않는다. 이 검사가 없으면
   * 1번 글에서 받은 허가로 2번 글 편집 화면에 들어갈 수 있다.
   * @param {number|string} id 편집하려는 게시글 ID
   * @returns {string} 허가된 비밀번호. 없거나 다른 글이면 빈 문자열
   */
  function consume(id) {
    if (postId.value === null) return ''
    if (String(id) !== postId.value) return ''
    return password.value
  }

  /** 허가를 버린다. 편집을 마쳤거나 취소했을 때 부른다. */
  function clear() {
    postId.value = null
    password.value = ''
  }

  return { postId, password, grant, consume, clear }
})
