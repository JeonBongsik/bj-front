<script setup>
// 카테고리별 장소 목록 화면 (시안 06번)
// 담당 범위: 카드 그리드 + 검색 + 페이지네이션 (전부 클라이언트)
// 7개 카테고리는 스키마가 같으므로 이 화면 하나가 route.params.contentTypeId를 읽어 재사용된다.
//
// 검색과 페이지네이션을 클라이언트에서 하는 이유: 백엔드에 q도 page도 없다.
// 어차피 카테고리당 최대 100건만 내려오므로 전부 받아 여기서 거르고 자른다.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Search } from '@lucide/vue'
import { getCategoryByContentTypeId } from '../constants/categories'
import { formatAddress } from '../utils/formatAddress'
import { fetchLocations } from '../api/locations'
import { useAsync } from '../composables/useAsync'
import AsyncState from '../components/AsyncState.vue'
import BaseBadge from '../components/BaseBadge.vue'
import Pagination from '../components/Pagination.vue'
import PlaceCard from '../components/PlaceCard.vue'
import PlaceModal from '../components/PlaceModal.vue'

const route = useRoute()

// 한 페이지에 4열 × 3줄. 시안 그리드가 4열이므로 배수로 잘라야 마지막 줄이 안 비뚤어진다.
const PAGE_SIZE = 12

// 라우트 파라미터(contentTypeId) → API 요청값(한글 category) 변환.
// 지원하지 않는 값이면 undefined가 되므로 화면에서 분기 처리한다.
const matched = computed(() => getCategoryByContentTypeId(route.params.contentTypeId))

// loading/error/실패 시 비우기/요청 경합 가드는 useAsync가 처리한다.
const { data: places, loading, error, run } = useAsync(fetchLocations, [])

const query = ref('')
const page = ref(1)

function load() {
  if (!matched.value) return
  // 🔴 API에는 category(한글 요청값 '축제공연행사'), 화면에는 label('축제·행사').
  // 여기에 label을 보내면 에러 없이 조용히 0건이 온다.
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

const totalPages = computed(() => Math.ceil(filtered.value.length / PAGE_SIZE))

// 🔴 page를 그대로 믿지 않고 여기서 한 번 가둔다.
// 5페이지를 보다가 검색어를 치면 결과가 2페이지뿐일 수 있는데,
// 그때 page가 5로 남아 있으면 slice가 빈 배열을 반환해 화면이 텅 빈다.
const currentPage = computed(() => Math.min(page.value, Math.max(1, totalPages.value)))

const paged = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

function changePage(next) {
  page.value = next
  // 페이지를 넘겼는데 화면이 그대로면 아무 일도 안 일어난 것처럼 보인다.
  // 목록 맨 위로 올려 새 페이지의 첫 카드를 보여준다.
  window.scrollTo({ top: 0 })
}

// 빈 상태는 두 종류다. "데이터가 없다"와 "검색 결과가 없다"를 구분해야
// 사용자가 검색어를 지워야 한다는 걸 안다.
const emptyText = computed(() =>
  query.value.trim() ? '검색 결과가 없습니다. 다른 검색어를 입력해 보세요.' : '표시할 장소가 없습니다.',
)

// 선택된 장소. null이면 모달이 닫힌 상태다.
// 상세 API가 없으므로 목록 레코드를 그대로 넘긴다 — 추가 호출이 없다.
const selectedPlace = ref(null)

// 검색어를 고치면 1페이지부터 다시 본다.
// (3페이지를 보던 중에 검색하면 결과의 3페이지가 아니라 처음이 나와야 한다)
watch(query, () => {
  page.value = 1
})

// 같은 화면에서 카테고리만 바뀌는 이동(/places/12 → /places/32)에도 다시 불러온다.
// 카테고리가 바뀌면 이전 검색어도 페이지도 의미가 없으므로 함께 되돌린다.
watch(
  matched,
  () => {
    query.value = ''
    page.value = 1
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
      <div class="heading">
        <!-- 화면에는 label. 15번의 label은 '축제·행사'다. -->
        <h1 class="title tight">{{ matched.label }}</h1>
        <BaseBadge tone="gray">공공데이터</BaseBadge>
      </div>

      <!-- 건수는 데이터를 받은 뒤에만 말할 수 있다.
           로딩·에러 중의 "총 0곳"은 사실이 아니라 아직 모르는 것이다. -->
      <p class="lede">
        서울시가 제공하는 {{ matched.label }} 정보예요<template v-if="!loading && !error">
          · 총 {{ places.length }}곳</template>
      </p>

      <div class="search">
        <label class="search-field">
          <Search class="search-icon" :size="15" aria-hidden="true" />
          <input
            v-model="query"
            type="search"
            class="search-input"
            placeholder="이름이나 주소로 검색"
            :aria-label="`${matched.label} 검색`"
          />
        </label>

        <!-- 검색 중일 때만 몇 건인지 알려준다 -->
        <p v-if="query.trim() && !loading && !error" class="search-count">{{ filtered.length }}곳</p>
      </div>

      <AsyncState
        :loading="loading"
        :error="error"
        :empty="filtered.length === 0"
        :empty-text="emptyText"
        @retry="load"
      >
        <ul class="grid">
          <li v-for="place in paged" :key="place.id">
            <PlaceCard :place="place" @select="selectedPlace = $event" />
          </li>
        </ul>

        <Pagination :current-page="currentPage" :total-pages="totalPages" @change="changePage" />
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
.heading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

/* 시안의 페이지 h1은 30px/800. 전역 타이포 상향(style.css 주석 참고) 2회로 34px이다. */
.title {
  margin: 0;
  font-size: 34px;
  font-weight: 800;
  color: var(--color-ink);
}

.lede {
  margin: 0 0 22px;
  color: var(--color-text-muted);
  font-size: 17px;
  font-weight: 500;
}

.search {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: 26px;
}

/* 시안: 테두리 없는 회색 필 입력창.
   label로 감싸서 필 어디를 눌러도 입력창에 포커스가 간다. */
.search-field {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 440px;
  padding: 14px 18px;
  border-radius: var(--radius-input);
  background: var(--color-input-bg);
}

/* 포커스 링은 입력창이 아니라 필 전체에 그린다 —
   테두리가 없어 input 자신에 링을 그리면 필 안에 링이 뜬 것처럼 보인다. */
.search-field:focus-within {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.search-icon {
  flex: none;
  color: var(--color-text-faint);
}

.search-input {
  width: 100%;
  border: none;
  background: none;
  color: var(--color-ink);
  font: inherit;
  font-size: 17px;
  font-weight: 500;
}

.search-input::placeholder {
  color: var(--color-text-faint);
}

.search-input:focus {
  /* 링은 .search-field가 그린다 */
  outline: none;
}

.search-count {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 16px;
  font-weight: 500;
  white-space: nowrap;
}

/* 시안: 4열 고정 그리드, gap 20px */
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

/* 🔴 min-width가 없으면 4열이 제각각 넓어지고 페이지에 가로 스크롤이 생긴다.
   1fr은 minmax(auto, 1fr)이라 트랙의 최소값이 아이템의 min-content가 되는데,
   카드 안 주소가 white-space: nowrap이라 min-content가 주소 한 줄 전체 너비다.
   ("서울특별시 서초구 반포대로 333 (반포동, 래미안 원베일리)" 같은 게 실제로 온다)
   0으로 낮춰야 트랙이 균등해지고, 그래야 주소의 말줄임도 비로소 동작한다. */
.grid > li {
  min-width: 0;
}

/* 태블릿 2열 → 모바일 1열 */
@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 560px) {
  .grid {
    grid-template-columns: 1fr;
  }

  .title {
    font-size: 28px;
  }
}
</style>
