<script setup>
// 게시판 목록 화면
// 담당 범위: 검색 + 글쓰기 버튼 + 목록 + 페이지네이션
//
// 검색과 페이지네이션을 둘 다 클라이언트에서 하는 이유:
// 백엔드에 q/page/size 파라미터가 없다. 전체를 받아 여기서 거르고 자른다.
//
// 게시판은 카테고리가 없는 단일 익명 게시판이다. /places/...와는 별개 기능이다.
import { computed, ref, watch } from 'vue'
import { fetchPosts } from '../api/posts'
import { useAsync } from '../composables/useAsync'
import AsyncState from '../components/AsyncState.vue'
import PostListItem from '../components/PostListItem.vue'
import Pagination from '../components/Pagination.vue'

// 한 페이지에 보여줄 글 수. 시드가 12건이라 2페이지가 되어 페이지네이션이 눈에 보인다.
const PAGE_SIZE = 10

// loading/error/실패 시 비우기/요청 경합 가드는 useAsync가 처리한다.
const { data: posts, loading, error, run: load } = useAsync(fetchPosts, [])

const query = ref('')
const page = ref(1)

// 제목과 본문으로 거른다. 백엔드가 최신순으로 정렬해서 주므로 재정렬하지 않는다.
const filtered = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return posts.value

  return posts.value.filter((post) => {
    const title = (post.title ?? '').toLowerCase()
    const content = (post.content ?? '').toLowerCase()
    return title.includes(keyword) || content.includes(keyword)
  })
})

// 결과가 0건이어도 페이지는 1이다. 0페이지는 없다.
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))

const paged = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

// 빈 상태는 두 종류다. "글이 없다"와 "검색 결과가 없다"를 구분해야
// 사용자가 검색어를 지워야 한다는 걸 안다.
const emptyText = computed(() =>
  query.value.trim() ? '검색 결과가 없습니다. 다른 검색어를 입력해 보세요.' : '아직 작성된 게시글이 없습니다.',
)

// 검색어가 바뀌면 1페이지로 돌아간다.
// 3페이지를 보다가 검색하면 결과는 1페이지뿐인데 3페이지에 머물러 빈 화면이 된다.
watch(query, () => {
  page.value = 1
})

// 🔴 페이지가 총 페이지 수를 넘으면 당겨온다.
// 위의 watch가 검색은 막지만, 글 삭제(8단계)로 목록이 줄어드는 경로도 있다.
// 보정하지 않으면 paged가 빈 배열이 되어 "글이 없다"로 잘못 보인다.
watch(totalPages, (count) => {
  if (page.value > count) page.value = count
})

load()
</script>

<template>
  <div class="container">
    <div class="head">
      <h1 class="title">게시판</h1>
      <RouterLink to="/posts/new" class="write">글쓰기</RouterLink>
    </div>

    <div class="search">
      <input
        v-model="query"
        type="search"
        class="search-input"
        placeholder="제목이나 내용으로 검색"
        aria-label="게시글 검색"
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
      <ul class="post-list">
        <PostListItem v-for="post in paged" :key="post.id" :post="post" />
      </ul>

      <Pagination :current-page="page" :total-pages="totalPages" @change="page = $event" />
    </AsyncState>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.title {
  margin: 0;
  font-size: 24px;
}

.write {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-primary);
  color: var(--color-surface);
  text-decoration: none;
}

.write:hover {
  opacity: 0.9;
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

.post-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  overflow: hidden;
}
</style>
