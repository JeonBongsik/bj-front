<script setup>
// 카테고리별 장소 목록 화면
// 담당 범위: 카드 그리드 + 검색(클라이언트 필터) + 카드 클릭 시 상세 모달
// 7개 카테고리는 스키마가 같으므로 이 화면 하나가 route.params.contentTypeId를 읽어 재사용된다.
//
// ⚠️ 아래 목록·스타일은 3단계 임시 배선이다.
// AsyncState / PlaceImage를 눈으로 검증하기 위한 최소 구현이며,
// 카드 그리드·검색·상세 모달은 5단계에서 제대로 만들면서 이 코드를 교체한다.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getCategoryByContentTypeId } from '../constants/categories'
import { fetchLocations } from '../api/locations'
import AsyncState from '../components/AsyncState.vue'
import PlaceImage from '../components/PlaceImage.vue'

const route = useRoute()

// 라우트 파라미터(contentTypeId) → API 요청값(한글 category) 변환.
// 지원하지 않는 값이면 undefined가 되므로 화면에서 분기 처리한다.
const matched = computed(() => getCategoryByContentTypeId(route.params.contentTypeId))

const places = ref([])
const loading = ref(false)
const error = ref(null)

async function load() {
  if (!matched.value) return

  loading.value = true
  error.value = null
  try {
    // API에는 category(한글 요청값)를 보낸다. 화면 표시에는 label을 쓴다.
    places.value = await fetchLocations(matched.value.category)
  } catch (err) {
    error.value = err
    // 🔴 실패했으면 이전 결과를 비운다. 남겨 두면 에러 화면 뒤에 옛 목록이 남는다.
    places.value = []
  } finally {
    loading.value = false
  }
}

// 같은 화면에서 카테고리만 바뀌는 이동(/places/12 → /places/32)에도 다시 불러온다.
watch(matched, load, { immediate: true })
</script>

<template>
  <div class="container">
    <template v-if="matched">
      <!-- 화면에는 label, API에는 category. 15번의 label은 '축제·행사'다. -->
      <h1>{{ matched.label }}</h1>

      <AsyncState
        :loading="loading"
        :error="error"
        :empty="places.length === 0"
        empty-text="조건에 맞는 장소가 없습니다."
        @retry="load"
      >
        <ul class="place-list">
          <li v-for="place in places" :key="place.id" class="place-item">
            <PlaceImage :src="place.firstimage" :alt="place.title" :category="place.category" />
            <p class="place-title">{{ place.title }}</p>
          </li>
        </ul>
      </AsyncState>
    </template>

    <template v-else>
      <h1>지원하지 않는 카테고리</h1>
      <p>요청한 값: {{ route.params.contentTypeId }}</p>
      <RouterLink to="/">홈으로 돌아가기</RouterLink>
    </template>
  </div>
</template>

<style scoped>
/* ⚠️ 3단계 임시 스타일. 5단계의 카드 그리드가 이 자리를 대체한다. */
.place-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--space-3);
}

.place-item {
  padding: var(--space-2);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.place-title {
  margin: var(--space-2) 0 0;
  font-size: 14px;
  color: var(--color-text);
}
</style>
