<script setup>
// 홈 화면
// 담당 범위: 배너 + 7개 카테고리 바로가기 + 최신 게시글
//
// 헤더에는 게시판 링크만 있다(AppHeader.vue 주석 참고).
// 즉 7개 카테고리 화면으로 가는 유일한 진입로가 아래 바로가기다.
import { computed } from 'vue'
import { CATEGORIES } from '../constants/categories'
import { fetchPosts } from '../api/posts'
import { useAsync } from '../composables/useAsync'
import AsyncState from '../components/AsyncState.vue'
import PostListItem from '../components/PostListItem.vue'

// 홈에 띄울 최신 게시글 수. 전체 목록은 /posts가 담당한다.
const LATEST_POST_COUNT = 5

// loading/error/실패 시 비우기는 useAsync가 처리한다.
const { data: posts, loading, error, run: load } = useAsync(fetchPosts, [])

// 백엔드가 최신순으로 정렬해서 주므로 앞에서 자르기만 한다. 다시 정렬하지 않는다.
const latestPosts = computed(() => posts.value.slice(0, LATEST_POST_COUNT))

// 라우트 파라미터가 없는 화면이라 진입 시 한 번만 부르면 된다.
load()
</script>

<template>
  <div class="container">
    <section class="banner">
      <h1 class="banner-title">지역정보 공유 커뮤니티 LocalHub</h1>
      <p class="banner-text">서울의 볼거리를 둘러보고, 게시판에서 의견을 나눠 보세요.</p>
    </section>

    <section class="section">
      <h2 class="section-title">카테고리</h2>
      <!-- 라우트에는 contentTypeId, 화면에는 label.
           한글을 URL에 넣지 않으려고 라우트를 숫자로 잡았다. -->
      <ul class="category-grid">
        <li v-for="item in CATEGORIES" :key="item.contentTypeId">
          <RouterLink :to="`/places/${item.contentTypeId}`" class="category-link">
            {{ item.label }}
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title">최신 게시글</h2>
        <RouterLink to="/posts" class="more-link">더보기</RouterLink>
      </div>

      <AsyncState
        :loading="loading"
        :error="error"
        :empty="latestPosts.length === 0"
        empty-text="아직 작성된 게시글이 없습니다."
        @retry="load"
      >
        <ul class="post-list">
          <PostListItem v-for="post in latestPosts" :key="post.id" :post="post" />
        </ul>
      </AsyncState>
    </section>
  </div>
</template>

<style scoped>
.banner {
  padding: var(--space-5) var(--space-4);
  margin-bottom: var(--space-5);
  border-radius: var(--radius-md);
  background: var(--color-primary-weak);
  text-align: center;
}

.banner-title {
  margin: 0;
  font-size: 28px;
  color: var(--color-primary);
}

.banner-text {
  margin: var(--space-2) 0 0;
  color: var(--color-text-weak);
}

.section {
  margin-bottom: var(--space-5);
}

.section-title {
  margin: 0 0 var(--space-3);
  font-size: 18px;
}

.category-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  /* 7개가 넓은 화면에서 한 줄, 좁아지면 자연히 접힌다. */
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: var(--space-2);
}

.category-link {
  display: block;
  padding: var(--space-3) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  color: var(--color-text);
  text-align: center;
  text-decoration: none;
}

.category-link:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

/* .section-head 안에서는 제목의 아래 여백을 .section-head가 대신 준다. */
.section-head .section-title {
  margin-bottom: 0;
}

.more-link {
  color: var(--color-text-weak);
  font-size: 14px;
  text-decoration: none;
}

.more-link:hover {
  color: var(--color-primary);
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
