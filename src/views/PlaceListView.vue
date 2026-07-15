<script setup>
// 카테고리별 장소 목록 화면
// 담당 범위: 카드 그리드 + 검색(클라이언트 필터)
// 7개 카테고리는 스키마가 같으므로 이 화면 하나가 route.params.contentTypeId를 읽어 재사용된다.
//
// 검색을 클라이언트에서 하는 이유: 백엔드에 q 파라미터가 없다.
// 어차피 카테고리당 최대 100건만 내려오므로 전부 받아 여기서 거른다.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getCategoryByContentTypeId } from '../constants/categories'
import { formatAddress } from '../utils/formatAddress'
import { fetchLocations } from '../api/locations'
import { useAsync } from '../composables/useAsync'
import AsyncState from '../components/AsyncState.vue'
import PlaceCard from '../components/PlaceCard.vue'
import PlaceModal from '../components/PlaceModal.vue'

const route = useRoute()

// 라우트 파라미터(contentTypeId) → API 요청값(한글 category) 변환.
// 지원하지 않는 값이면 undefined가 되므로 화면에서 분기 처리한다.
const matched = computed(() => getCategoryByContentTypeId(route.params.contentTypeId))

// loading/error/실패 시 비우기/요청 경합 가드는 useAsync가 처리한다.
const { data: places, loading, error, run } = useAsync(fetchLocations, [])

const query = ref('')

function load() {
  if (!matched.value) return
  // API에는 category(한글 요청값)를 보낸다. 화면 표시에는 label을 쓴다.
  run(matched.value.category)
}

// 제목과 주소로 거른다.
// 주소는 formatAddress로 만든다 — 카드가 보여주는 것과 검색이 찾는 것이 반드시 같아야 한다.
const filtered = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return places.value

  return places.value.filter((place) => {
    const title = (place.title ?? '').toLowerCase()
    const address = formatAddress(place).toLowerCase()
    return title.includes(keyword) || address.includes(keyword)
  })
})

// 빈 상태는 두 종류다. "데이터가 없다"와 "검색 결과가 없다"를 구분해야
// 사용자가 검색어를 지워야 한다는 걸 안다.
const emptyText = computed(() =>
  query.value.trim() ? '검색 결과가 없습니다. 다른 검색어를 입력해 보세요.' : '표시할 장소가 없습니다.',
)

// 선택된 장소. null이면 모달이 닫힌 상태다.
// 상세 API가 없으므로 목록 레코드를 그대로 넘긴다 — 추가 호출이 없다.
const selectedPlace = ref(null)

// 같은 화면에서 카테고리만 바뀌는 이동(/places/12 → /places/32)에도 다시 불러온다.
// 카테고리가 바뀌면 이전 검색어는 의미가 없으므로 함께 비운다.
watch(
  matched,
  () => {
    query.value = ''
    // 카테고리가 바뀌면 열려 있던 모달도 닫는다
    selectedPlace.value = null
    load()
  },
  { immediate: true },
)
</script>

<template>
  <div class="container">
    <template v-if="matched">
      <!-- 화면에는 label, API에는 category. 15번의 label은 '축제·행사'다. -->
      <h1 class="title">{{ matched.label }}</h1>

      <div class="search">
        <input
          v-model="query"
          type="search"
          class="search-input"
          placeholder="이름이나 주소로 검색"
          :aria-label="`${matched.label} 검색`"
        />
        <!-- 검색 중일 때만 몇 건인지 알려준다 -->
        <!-- 데이터를 못 받은 상태의 0건은 "검색 결과 없음"이 아니므로, 로딩과 에러 중일 때는 건수를 표시하지 않음 -->
        <p v-if="query.trim() && !loading && !error" class="search-count">{{ filtered.length }}건</p>
      </div>

      <AsyncState
        :loading="loading"
        :error="error"
        :empty="filtered.length === 0"
        :empty-text="emptyText"
        @retry="load"
      >
        <ul class="grid">
          <li v-for="place in filtered" :key="place.id">
            <PlaceCard :place="place" @select="selectedPlace = $event" />
          </li>
        </ul>
      </AsyncState>

      <PlaceModal :place="selectedPlace" @close="selectedPlace = null" />
    </template>

    <template v-else>
      <h1>지원하지 않는 카테고리</h1>
      <p>요청한 값: {{ route.params.contentTypeId }}</p>
      <RouterLink to="/">홈으로 돌아가기</RouterLink>
    </template>
  </div>
</template>

<style scoped>
.title {
  margin: 0 0 var(--space-3);
  font-size: 24px;
}

.search {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.search-input {
  flex: 1;
  max-width: 360px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.search-input:focus {
  outline: 2px solid var(--color-primary);
  outline-offset: -1px;
}

.search-count {
  margin: 0;
  color: var(--color-text-weak);
  font-size: 14px;
}

.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--space-3);
}
</style>
