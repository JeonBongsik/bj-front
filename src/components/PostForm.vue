<script setup>
// 게시글 입력 폼 — 작성과 수정이 함께 쓴다
//
// 🔴 비밀번호 칸은 작성할 때만 뜬다(withPassword).
// 수정은 상세 화면의 모달에서 이미 비밀번호를 확인했고, 확인된 값이
// postEditPermit 스토어에 담겨 있다. 두 번 물을 이유가 없다.
// 애초에 응답에 password가 오지 않으므로 기존 비밀번호를 폼에 채울 수도 없다.
//
// 🔴 비밀번호는 평문으로 다룬다. 해싱하지 않는다 —
// 과제 의뢰서에 명시된 의도된 교육용 설계다. 여기서 "개선"하지 말 것.
//
// 🔴 이 컴포넌트는 API를 모른다. submit을 쏠 뿐이고
// 실제 호출(POST/PUT)과 403 분기는 쓰는 쪽(뷰)이 한다.
//
// 🔴 지역(district)은 아직 백엔드 posts 테이블에 없다.
// 여기서 고른 값은 목업에만 저장되고, 실서버에서는 조용히 버려진 뒤
// normalize.js가 id 해시로 다시 채운다. 팀원이 컬럼을 추가하면 해소된다
// (api/posts.js의 createPost 주석 참고).
import { computed, ref, watch } from 'vue'
import { DISTRICT_ZONES } from '../constants/districts'

const props = defineProps({
  // 수정일 때 기존 값을 채워 넣는다. 작성일 때는 빈 문자열.
  initialTitle: { type: String, default: '' },
  initialContent: { type: String, default: '' },
  // 비우면 아무것도 안 고른 상태로 시작한다. 기본값을 넣지 않는 게 중요하다(아래 참고).
  initialDistrict: { type: String, default: '' },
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
// 🔴 기본값을 넣지 않는다. select를 '강남구'로 시작하면 지역을 신경 쓰지 않은 글이
// 전부 강남구로 저장되어 뱃지도 홈 카토그램도 거짓말이 된다.
// 빈 문자열로 두고 canSubmit이 막는다.
const district = ref(props.initialDistrict)
const password = ref('')

// 🔴 수정 화면은 글을 비동기로 받아온다. 즉 이 컴포넌트가 마운트될 때는
// initialTitle이 아직 빈 문자열이고, 나중에 채워진다.
// 이 watch가 없으면 폼이 영영 비어 있어 저장하는 순간 글이 지워진다.
watch(
  () => [props.initialTitle, props.initialContent, props.initialDistrict],
  ([nextTitle, nextContent, nextDistrict]) => {
    title.value = nextTitle
    content.value = nextContent
    district.value = nextDistrict
  },
)

// 제목·내용·지역은 필수. 비밀번호는 작성일 때만 필수.
// 공백만 넣고 저장하는 걸 막으려고 trim으로 본다.
const canSubmit = computed(() => {
  if (props.loading) return false
  if (!title.value.trim() || !content.value.trim()) return false
  // 지역은 필수다. 안 고르면 빈 문자열이라 여기서 걸린다.
  if (!district.value) return false
  if (props.withPassword && !password.value) return false
  return true
})

function onSubmit() {
  if (!canSubmit.value) return

  emit('submit', {
    title: title.value.trim(),
    content: content.value.trim(),
    district: district.value,
    // 수정일 때는 빈 문자열. 쓰는 쪽이 스토어의 비밀번호를 대신 넣는다.
    password: props.withPassword ? password.value : '',
  })
}
</script>

<template>
  <!-- @submit.prevent — Enter로 제출되게 하되 페이지가 새로고침되지 않게 한다 -->
  <form class="form" @submit.prevent="onSubmit">
    <label class="label" for="post-district">지역</label>
    <select id="post-district" v-model="district" class="input select" :disabled="loading">
      <!-- 🔴 빈 첫 항목이 "필수"를 만든다. disabled라 한 번 고르면 되돌아올 수 없다. -->
      <option value="" disabled>지역을 선택하세요</option>
      <!-- 25개를 평평하게 늘어놓으면 원하는 구를 찾기 어렵다. 권역으로 묶어 준다. -->
      <optgroup v-for="zone in DISTRICT_ZONES" :key="zone.value" :label="zone.value">
        <option v-for="name in zone.districts" :key="name" :value="name">{{ name }}</option>
      </optgroup>
    </select>

    <label class="label" for="post-title">제목</label>
    <input
      id="post-title"
      v-model="title"
      type="text"
      class="input"
      placeholder="어떤 이야기인가요?"
      :disabled="loading"
      maxlength="100"
    />

    <label class="label" for="post-content">내용</label>
    <textarea
      id="post-content"
      v-model="content"
      class="input textarea"
      rows="5"
      placeholder="자유롭게 적어 주세요"
      :disabled="loading"
    />

    <!-- 작성할 때만. 수정은 이미 확인했다. -->
    <template v-if="withPassword">
      <label class="label" for="post-password">수정용 비밀번호</label>
      <input
        id="post-password"
        v-model="password"
        type="password"
        class="input password"
        autocomplete="off"
        :disabled="loading"
      />
      <!-- 🔴 평문 저장을 사용자에게 그대로 알린다. 과제에 명시된 의도된 설계이므로
           숨기지 않는다. 시안의 마이크로카피를 그대로 쓴다. -->
      <p class="hint">이 글을 수정·삭제할 때 사용해요 · 교육용 프로젝트라 평문으로 저장됩니다</p>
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
/* 🔴 시안의 작성 화면은 카드가 아니다. 흰 페이지 위에 회색 필 입력창만 얹혀 있다.
   그래서 폼 자체에는 배경도 테두리도 주지 않는다.
   대신 입력창(--color-input-bg)이 배경에 녹지 않으려면 부모 화면이 흰색이어야 한다 —
   PostCreateView/PostEditView가 .page로 흰 배경을 깔아 주는 것을 전제로 한다. */
.form {
  max-width: 760px;
}

.label {
  display: block;
  margin-bottom: 7px;
  color: var(--color-text);
  font-size: 16px;
  font-weight: 700;
}

/* 🔴 필드 간격은 "취소/등록하기가 스크롤 없이 보이는가"가 기준이다.
   작성 화면은 필드가 4개(지역·제목·내용·비밀번호)라 여기서 4px만 늘려도
   버튼이 접힌 화면 아래로 밀린다. */
.label:not(:first-child) {
  margin-top: 16px;
}

/* 시안의 입력창은 테두리가 없다. 회색 필 자체가 입력 가능한 자리를 알린다. */
.input {
  width: 100%;
  padding: 13px 18px;
  border: none;
  border-radius: var(--radius-input);
  background: var(--color-input-bg);
  color: var(--color-ink);
  font: inherit;
  font-size: 18px;
  font-weight: 500;
}

.input::placeholder {
  color: var(--color-text-faint);
  font-weight: 500;
}

/* 테두리가 없으므로 포커스는 안쪽 링으로 표시한다.
   바깥쪽으로 그리면 옆 요소와 겹친다. */
.input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.input:disabled {
  color: var(--color-text-muted);
}

/* appearance를 끄면 네이티브 화살표가 사라지므로 직접 그린다.
   (select 안에는 아이콘 컴포넌트를 넣을 수 없다) */
.select {
  padding-right: 44px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23adb5bd' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 16px center;
  cursor: pointer;
  appearance: none;
}

.textarea {
  min-height: 120px;
  /* 세로로만 늘리게 한다. 가로로 늘리면 폼이 깨진다. */
  resize: vertical;
  line-height: 1.8;
}

/* 비밀번호는 짧다. 입력란이 폼 전체 폭이면 빈칸만 넓어 보인다. */
.password {
  max-width: 300px;
  letter-spacing: 0.35em;
}

.hint {
  margin: 6px 0 0;
  color: var(--color-text-faint);
  font-size: 15px;
  font-weight: 500;
}

.error {
  margin: var(--space-2) 0 0;
  color: var(--color-danger);
  font-size: 16px;
  font-weight: 500;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.button {
  padding: 13px 30px;
  border: none;
  border-radius: var(--radius-input);
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.button:disabled {
  cursor: default;
}

.cancel {
  background: var(--color-input-bg);
  color: var(--color-text-weak);
}

.cancel:hover:not(:disabled) {
  background: var(--color-border);
  color: var(--color-ink);
}

.confirm {
  background: var(--color-primary);
  color: #fff;
}

.confirm:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.confirm:disabled {
  background: var(--color-border);
  color: var(--color-text-faint);
}

@media (max-width: 640px) {
  .actions {
    /* 좁은 화면에서 두 버튼이 나란히 서면 각자 너무 좁아진다. */
    flex-direction: column-reverse;
  }

  .button {
    width: 100%;
  }
}
</style>
