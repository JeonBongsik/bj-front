<script setup>
// 수다방 — 커뮤니티 게시판 목록
// 담당 범위: 주제 세그먼트 + 지역 필터 + 검색 + 정렬 + 목록 + 페이지네이션
//
// 🔴 검색·필터·정렬·페이지네이션이 전부 클라이언트다.
// 백엔드에 q/sort/page/size 파라미터가 없다. 전체를 받아 여기서 거르고 자른다.
// (GET /api/posts는 최신순으로 정렬된 배열 하나를 줄 뿐이다)
//
// 수다방은 카테고리가 없는 단일 익명 게시판이다. /places/...(공공데이터)와는 별개 기능이고,
// 여기 세그먼트의 "주제"는 공공데이터 카테고리와 다른 축이다(constants/topics.js 참고).
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search } from '@lucide/vue'
import { fetchPosts } from '../api/posts'
import { useAsync } from '../composables/useAsync'
import { isDistrict } from '../constants/districts'
import { ALL_TOPICS, TOPICS } from '../constants/topics'
import AsyncState from '../components/AsyncState.vue'
import BaseButton from '../components/BaseButton.vue'
import PostListItem from '../components/PostListItem.vue'
import Pagination from '../components/Pagination.vue'

// 한 페이지에 보여줄 글 수. 목업이 80건대라 8~9페이지가 되어 페이지네이션이 제 몫을 한다.
const PAGE_SIZE = 10

const LATEST = 'latest'
const POPULAR = 'popular'

const route = useRoute()
const router = useRouter()

// loading/error/실패 시 비우기/요청 경합 가드는 useAsync가 처리한다.
const { data: posts, loading, error, run: load } = useAsync(fetchPosts, [])

const query = ref('')
const topic = ref(ALL_TOPICS)
const sort = ref(LATEST)
const page = ref(1)

// 🔴 홈 카토그램이 /posts?district=강남구로 보낸다. Track D와의 계약이다.
//
// 쿼리는 주소창에 노출되어 있어 사용자가 손으로 고칠 수 있다. 검증 없이 쓰면
// ?district=없는구로 들어왔을 때 0건 목록에 "없는구 필터 해제" 칩이 뜬다.
// isDistrict를 통과 못 하면 필터가 없는 것으로 친다.
const district = computed(() => (isDistrict(route.query.district) ? route.query.district : null))

function clearDistrict() {
  // district만 빼고 나머지 쿼리는 남긴다. 나중에 다른 쿼리가 붙어도 이 함수가 지우지 않는다.
  const { district: _removed, ...rest } = route.query
  // replace를 쓰는 이유: 칩을 껐다 켰다 할 때마다 히스토리가 쌓이면
  // 뒤로가기가 카토그램이 아니라 같은 화면의 이전 필터 상태로 간다.
  router.replace({ path: '/posts', query: rest })
}

const filtered = computed(() => {
  const keyword = query.value.trim().toLowerCase()

  // filter가 새 배열을 주므로 아래 sort는 posts.value를 건드리지 않는다.
  // 🔴 posts.value.sort()를 직접 부르면 useAsync가 쥔 원본이 제자리에서 뒤집혀
  // 정렬을 최신순으로 되돌려도 백엔드가 준 순서가 이미 사라져 있다.
  const result = posts.value.filter((post) => {
    if (district.value && post.district !== district.value) return false
    if (topic.value !== ALL_TOPICS && post.topic !== topic.value) return false
    if (!keyword) return true

    const title = (post.title ?? '').toLowerCase()
    const content = (post.content ?? '').toLowerCase()
    return title.includes(keyword) || content.includes(keyword)
  })

  // 인기순은 파생 viewCount 기준이다. 어댑터가 항상 채워 주므로(normalize.js)
  // 백엔드에 view_count 컬럼이 생겨도 이 줄은 그대로 동작한다.
  if (sort.value === POPULAR) {
    return result.sort((a, b) => b.viewCount - a.viewCount)
  }

  // 최신순은 백엔드가 이미 정렬해서 준 순서 그대로다. 다시 정렬하지 않는다.
  return result
})

// 결과가 0건이어도 페이지는 1이다. 0페이지는 없다.
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))

const paged = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

// 빈 상태의 이유를 구분해서 알려준다. 그냥 "글이 없습니다"라고 하면
// 사용자는 자기가 건 필터 때문인 걸 모르고 화면이 고장 났다고 생각한다.
const emptyText = computed(() => {
  if (query.value.trim()) return '검색 결과가 없어요. 다른 검색어로 찾아보세요.'
  if (district.value) return `${district.value}에 올라온 글이 아직 없어요.`
  if (topic.value !== ALL_TOPICS) return `'${topic.value}' 주제의 글이 아직 없어요.`
  return '아직 작성된 게시글이 없어요. 첫 글을 남겨 보세요!'
})

// 필터가 걸렸을 때만 건수를 알려준다. 전체 목록에서 "84건"은 정보가 아니라 소음이다.
const showCount = computed(() => Boolean(query.value.trim() || district.value))

// 🔴 조건이 바뀌면 1페이지로 돌아간다.
// 3페이지를 보다가 검색하면 결과는 1페이지뿐인데 3페이지에 머물러 빈 화면이 된다.
watch([query, topic, sort, district], () => {
  page.value = 1
})

// 🔴 페이지가 총 페이지 수를 넘으면 당겨온다.
// 위의 watch가 필터 변경은 막지만, 글 삭제로 목록이 줄어드는 경로도 있다.
// 보정하지 않으면 paged가 빈 배열이 되어 "글이 없다"로 잘못 보인다.
watch(totalPages, (count) => {
  if (page.value > count) page.value = count
})

load()
</script>

<template>
  <!-- 🔴 .page가 .container 바깥에 있는 이유: 시안의 수다방은 화면 전체가 흰색이다.
       .container는 max-width 1180px에 가운데 정렬이라, 여기에 배경을 주면 흰 기둥
       양옆으로 회색 여백이 남는다. 배경은 폭 제한 바깥에서 깔아야 가장자리까지 찬다. -->
  <div class="page">
    <div class="container">
      <h1 class="title tight">수다방</h1>
      <p class="subtitle">서울살이·여행 이야기를 익명으로 자유롭게 나눠요</p>

      <!-- 주제 세그먼트. 라디오 그룹처럼 동작하므로 aria-pressed로 선택 상태를 알린다. -->
      <div class="segments" role="group" aria-label="주제 선택">
        <button
          type="button"
          class="segment"
          :class="{ active: topic === ALL_TOPICS }"
          :aria-pressed="topic === ALL_TOPICS"
          @click="topic = ALL_TOPICS"
        >
          전체
        </button>
        <button
          v-for="item in TOPICS"
          :key="item.value"
          type="button"
          class="segment"
          :class="{ active: topic === item.value }"
          :aria-pressed="topic === item.value"
          @click="topic = item.value"
        >
          {{ item.label }}
        </button>
      </div>

      <!-- 카토그램에서 넘어왔을 때만 뜬다. 필터가 걸린 걸 눈에 보이게 하고 끌 수 있게 한다. -->
      <div v-if="district" class="district-row">
        <span class="district-chip">
          {{ district }}
          <button
            type="button"
            class="district-clear"
            :aria-label="`${district} 지역 필터 해제`"
            @click="clearDistrict"
          >
            ×
          </button>
        </span>
        <span class="district-note">이 지역의 글만 보고 있어요</span>
      </div>

      <div class="toolbar">
        <div class="search">
          <Search class="search-icon" :size="18" aria-hidden="true" />
          <input
            v-model="query"
            type="search"
            class="search-input"
            placeholder="어떤 이야기가 궁금하세요?"
            aria-label="게시글 검색"
          />
        </div>

        <!-- 시안의 "인기순 ▾"은 네이티브 select다. 목록을 직접 그리면 키보드·모바일
             동작을 전부 다시 만들어야 해서, 화살표만 얹고 select를 그대로 쓴다. -->
        <select v-model="sort" class="sort" aria-label="정렬 기준">
          <option :value="LATEST">최신순</option>
          <option :value="POPULAR">인기순</option>
        </select>

        <BaseButton to="/posts/new">글쓰기</BaseButton>
      </div>

      <!-- 데이터를 못 받은 상태의 0건은 "검색 결과 없음"이 아니다.
           로딩·에러 중에는 건수를 띄우지 않는다. -->
      <p v-if="showCount && !loading && !error" class="count">{{ filtered.length }}건</p>

      <AsyncState
        :loading="loading"
        :error="error"
        :empty="filtered.length === 0"
        :empty-text="emptyText"
        @retry="load"
      >
        <!-- 목록에 이름을 붙여 준다. 화면에는 안 보이지만 스크린리더가 h1 다음에
             이 h2를 읽으므로, 각 행의 제목이 h3로 자연스럽게 이어진다. -->
        <h2 class="sr-only">게시글 목록</h2>
        <ul class="post-list">
          <PostListItem v-for="post in paged" :key="post.id" :post="post" />
        </ul>

        <Pagination :current-page="page" :total-pages="totalPages" @change="page = $event" />
      </AsyncState>
    </div>
  </div>
</template>

<style scoped>
/* 🔴 시안의 수다방은 흰 화면이다. 앱 셸(App.vue)은 배경을 정하지 않고 :root의
   --color-bg(회색)가 그대로 비치므로, 흰 배경이 필요한 화면이 직접 깐다.
   시안도 같은 구조다 — 프레임 기본이 흰색이고 홈만 자기 영역을 회색으로 칠한다.
   min-height: 100%는 글이 적어도(검색 결과 0건 등) 흰 배경이 화면 아래까지 차게 한다. */
.page {
  min-height: 100%;
  background: var(--color-surface);
}

.title {
  margin: 0 0 var(--space-1);
  color: var(--color-ink);
  font-size: 30px;
  font-weight: 800;
}

.subtitle {
  margin: 0 0 22px;
  color: var(--color-text-muted);
  font-size: 15px;
  font-weight: 500;
}

.segments {
  display: flex;
  gap: var(--space-2);
  margin-bottom: 20px;
  /* 모바일에서 5개가 한 줄에 안 들어간다. 줄바꿈 대신 가로 스크롤로 민다 —
     세그먼트가 두 줄이 되면 툴바까지 밀려 내려가 화면이 흐트러진다. */
  overflow-x: auto;
  /* 스크롤바가 뜨는 브라우저에서 칩이 잘리지 않게 자리를 준다. */
  padding-bottom: var(--space-1);
  scrollbar-width: none;
}

.segments::-webkit-scrollbar {
  display: none;
}

.segment {
  flex: none;
  padding: 9px 18px;
  border: none;
  border-radius: var(--radius-btn);
  background: var(--color-input-bg);
  color: var(--color-text-weak);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.segment:hover:not(.active) {
  background: var(--color-border);
  color: var(--color-ink);
}

.segment:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.segment.active {
  background: var(--color-primary);
  color: #fff;
  font-weight: 700;
}

.district-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.district-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 6px 14px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font-size: 14px;
  font-weight: 700;
}

.district-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: background var(--transition);
}

.district-clear:hover {
  background: rgba(49, 130, 246, 0.16);
}

.district-clear:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.district-note {
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 500;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.search {
  position: relative;
  flex: 1;
  /* 검색바가 화면 끝까지 늘어나면 오른쪽 버튼들과 너무 멀어진다. */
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
  font-size: 15px;
  font-weight: 500;
}

.search-input::placeholder {
  color: var(--color-text-faint);
  font-weight: 500;
}

.search-input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.sort {
  flex: none;
  height: 44px;
  /* 오른쪽은 화살표 자리. appearance를 끄면 네이티브 화살표가 사라지므로
     background-image로 직접 그린다(아이콘 컴포넌트를 select 안에 넣을 수는 없다). */
  padding: 0 34px 0 16px;
  border: none;
  border-radius: var(--radius-input);
  background-color: var(--color-input-bg);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234e5968' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  color: var(--color-text-weak);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  appearance: none;
}

.sort:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.count {
  margin: 0 0 var(--space-3);
  color: var(--color-text-muted);
  font-size: 14px;
  font-weight: 500;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* 화면에서만 감춘다. 스크린리더는 읽는다.
   display: none이나 visibility: hidden은 스크린리더도 건너뛰므로 쓰면 안 된다. */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 640px) {
  .title {
    font-size: 26px;
  }

  /* 검색바가 한 줄을 다 쓰고, 정렬·글쓰기가 그 아래로 내려간다. */
  .toolbar {
    flex-wrap: wrap;
  }

  .search {
    flex-basis: 100%;
  }
}
</style>
