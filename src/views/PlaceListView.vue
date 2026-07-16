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
import { fetchLocations, LOCATIONS_LIMIT } from '../api/locations'
import { useAsync } from '../composables/useAsync'
import AsyncState from '../components/AsyncState.vue'
import Pagination from '../components/Pagination.vue'
import PlaceCard from '../components/PlaceCard.vue'
import PlaceModal from '../components/PlaceModal.vue'

const route = useRoute()

// 한 페이지에 4열 × 2줄. 시안 그리드가 4열이므로 배수로 잘라야 마지막 줄이 안 비뚤어진다.
const PAGE_SIZE = 8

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

// 🔴 응답이 상한(LOCATIONS_LIMIT)에 걸렸으면 이게 전부가 아니다.
// 예전 문구는 이 길이를 "총 100곳"이라고 단언했는데, 관광지 원본은 783건이므로
// 화면이 "서울 관광지는 100곳"이라고 거짓말을 하고 있었다.
//
// 지금 데이터에서 상한 미만은 여행코스(51건)뿐이고 나머지 6종은 전부 정확히 100이다.
// 백엔드가 상한을 올리면 이 분기는 저절로 안 탄다 — 숫자를 여기 박지 않은 이유다.
const capped = computed(() => places.value.length >= LOCATIONS_LIMIT)

// '추렸어요' 한 단어가 "이게 전부는 아니다"를 떠안는다. 상한 미만일 때만 단언한다.
// '곳'에 받침이 있어 '을 추렸어요'/'이에요' 둘 다 조사 분기 없이 붙는다.
const countPhrase = computed(() =>
  capped.value ? `${places.value.length}곳을 추렸어요` : `${places.value.length}곳이에요`,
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
      <!-- 🔴 여기 있던 '공공데이터' 회색 뱃지를 제목 위 아이브로우로 올렸다.
           이 화면이 무슨 데이터인지 말하는 관용구는 홈 히어로가 이미 갖고 있다
           (HomeView의 .eyebrow — "SEOUL · 공공데이터 기반 지역 커뮤니티", 파란 800).
           사용자는 홈 칩 → 전체보기로 바로 여기 오는데, 같은 신호를 뱃지라는 다른
           형태로 말하고 있었다. 34px h1 옆의 14px 회색 알약이 제목 베이스라인과
           싸우던 것도 같은 원인이다.

           시안 화면 06은 'h1 + 공공데이터 뱃지'지만 시안에는 홈 아이브로우와의
           대조가 없었다. 출처 표기라는 역할은 그대로 남고 형태만 화면 간에 통일된다. -->
      <p class="eyebrow">SEOUL · 공공데이터</p>

      <!-- 화면에는 label. 15번의 label은 '축제·행사'다. -->
      <h1 class="title tight">{{ matched.label }}</h1>

      <!-- 출처는 아이브로우가, 검색 방법은 검색창 placeholder가 이미 말한다.
           여기는 label이 못 하는 "그래서 뭐가 들어 있는데?"에만 답한다 —
           그래서 7개 화면이 같은 문구를 쓰지 않고 카테고리마다 다르다.
           문구와 그 실측 근거는 constants/categories.js에 있다.

           건수는 데이터를 받은 뒤에만 말할 수 있다.
           로딩·에러 중의 "0곳"은 사실이 아니라 아직 모르는 것이다.
           그동안은 desc만 남는다(문구가 늘어날 뿐 자리는 안 흔들린다). -->
      <p class="lede">
        {{ matched.desc }}<template v-if="!loading && !error"> {{ countPhrase }}</template>
      </p>

      <div class="search">
        <!-- 🔴 label 안에 아이콘을 absolute로 얹는다. 예전에는 label이 직접 flex라
             아이콘·입력창이 나란히 서고 label의 padding(14px 18px)이 높이를 정했다 —
             그래서 이 검색창만 53px이고 수다방 것은 44px이었다. 두 화면을 오가면
             검색창이 커졌다 작아진다. 이제 높이는 input이 정하고(44px) label은
             자리만 잡으므로 두 화면이 같은 치수로 그려진다.
             label로 감싸는 건 그대로다 — 아이콘 위를 눌러도 입력창에 포커스가 간다. -->
        <label class="search-field">
          <Search class="search-icon" :size="18" aria-hidden="true" />
          <!-- 🔴 v-model이 아닌 이유: 한글 조합 중에는 v-model이 값을 흘리지 않아
               "북촌"을 다 치고 손을 떼도 검색이 안 되고 엔터를 눌러야 도는 증상이 난다.
               (PostListView의 같은 자리에 자세한 설명이 있다) -->
          <input
            :value="query"
            type="search"
            class="search-input"
            placeholder="이름이나 주소로 검색"
            :aria-label="`${matched.label} 검색`"
            @input="query = $event.target.value"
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
            <!-- keyword를 넘기면 카드가 제목·주소의 맞은 글자를 강조한다.
                 홈 캐러셀은 검색이 없어 안 넘기고, 그러면 강조도 없다. -->
            <PlaceCard :place="place" :keyword="query" @select="selectedPlace = $event" />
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
/* HomeView의 .eyebrow와 같은 치수·같은 색이다. 같은 역할이므로 같게 그린다.
   --color-primary(#3182f6)는 흰 배경에서 3.71:1로 미달이라 한 단계 진한 파랑을 쓴다
   (HomeView의 .eyebrow 주석 참고). */
.eyebrow {
  margin: 0;
  color: var(--color-primary-strong);
  font-size: 17px;
  font-weight: 800;
}

/* 시안의 페이지 h1은 30px/800. 전역 타이포 상향(style.css 주석 참고) 2회로 34px이다.
   위 간격 12px은 홈 히어로의 아이브로우–h1 간격과 같다. */
.title {
  margin: 12px 0 var(--space-1);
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

/* 🔴 아래 세 규칙은 PostListView의 .search / .search-icon / .search-input과
   같은 치수여야 한다. 두 화면의 검색창이 다르게 생길 이유가 없다.
   한쪽을 고치면 다른 쪽도 같이 고칠 것. */
.search-field {
  position: relative;
  flex: 1;
  max-width: 440px;
  /* 검색어가 길어도 필드가 오른쪽 건수를 밀어내지 않게 한다. */
  min-width: 0;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 16px;
  transform: translateY(-50%);
  color: var(--color-text-faint);
  /* 아이콘 위를 클릭해도 입력란에 포커스가 가게 한다. */
  pointer-events: none;
}

/* 시안: 테두리 없는 회색 필 입력창. 높이는 여기서 정한다. */
.search-input {
  width: 100%;
  height: 44px;
  /* 왼쪽은 아이콘 자리를 비워 둔다. */
  padding: 0 var(--space-3) 0 42px;
  border: none;
  border-radius: var(--radius-input);
  background: var(--color-input-bg);
  color: var(--color-ink);
  font: inherit;
  font-size: 17px;
  font-weight: 500;
}

.search-input::placeholder {
  color: var(--color-text-faint);
  font-weight: 500;
}

/* 테두리가 없으므로 링을 안쪽에 그린다(offset: -2px). 바깥에 그리면 회색 필과
   링 사이가 떠 보인다. PostListView도 같은 값이다. */
.search-input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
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
