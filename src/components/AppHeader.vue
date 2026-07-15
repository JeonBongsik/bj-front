<script setup>
// 전역 헤더 (GNB) — 시안 공통 네비게이션
//
// 좌: 로고 + "서울" 뱃지 / 중앙: 홈·수다방·관광지·문화시설·축제 / 우: 글쓰기
//
// 🔴 메뉴는 두 축이 섞여 있는 게 아니다. 순서에 의미가 있다.
//   - 홈 옆 '수다방'  = 커뮤니티(사용자가 글을 쓰는 곳, /posts)
//   - 관광지/문화시설/축제 = 공공데이터 조회 전용(/places/:contentTypeId)
// 이 둘을 UI에서 섞지 않는 것이 시안 IA의 핵심이다.
import { useRoute } from 'vue-router'
import BaseButton from './BaseButton.vue'
import { getCategoryByContentTypeId } from '../constants/categories'

const route = useRoute()

// GNB에 노출하는 공공데이터 카테고리. 전체 7종이 아니라 시안이 그린 3종만이다.
// 나머지 4종(여행코스·레포츠·숙박·쇼핑)은 홈의 카테고리 칩으로 들어간다.
//
// label을 categories.js에서 그대로 끌어오지 않고 여기서 정하는 이유:
// 15번의 공용 label은 '축제·행사'인데 시안 GNB는 폭이 좁아 '축제'로 줄여 그렸다.
// 어디까지나 표시용 텍스트이며, API 요청값(category)과는 무관하다.
const PLACE_NAV = [
  { contentTypeId: '12', label: '관광지' },
  { contentTypeId: '14', label: '문화시설' },
  { contentTypeId: '15', label: '축제' },
].map((item) => {
  // 경로를 손으로 쓰지 않고 상수를 거쳐 만든다. 없는 id면 여기서 바로 티가 난다.
  const to = `/places/${getCategoryByContentTypeId(item.contentTypeId).contentTypeId}`
  return { ...item, to, match: (path) => path === to }
})

// 🔴 RouterLink의 active-class를 쓰지 않고 경로로 직접 판정한다.
// vue-router의 active 판정은 문자열 접두사가 아니라 matched route record 기준이다.
// 우리 라우트는 평면이라(/posts와 /posts/:id가 부모-자식이 아니다) to="/posts" 링크가
// /posts/new·/posts/42에서 active로 잡히지 않는다. 그대로 두면 글 상세·작성 화면에서
// GNB 강조가 통째로 꺼진다 — 정작 수다방을 가장 많이 쓰는 화면들이다.
const NAV = [
  { to: '/', label: '홈', match: (path) => path === '/' },
  // 글 목록·상세·작성·수정은 전부 '수다방' 안이다.
  { to: '/posts', label: '수다방', match: (path) => path === '/posts' || path.startsWith('/posts/') },
  ...PLACE_NAV,
]
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink to="/" class="brand" aria-label="로컬허브 홈">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-name tight">로컬허브</span>
        <!-- 선정 권역. 데이터가 서울뿐이므로 고정값이다. -->
        <span class="brand-area">서울</span>
      </RouterLink>

      <nav class="nav" aria-label="주요 메뉴">
        <RouterLink
          v-for="item in NAV"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ 'is-current': item.match(route.path) }"
          :aria-current="item.match(route.path) ? 'page' : undefined"
          active-class=""
          exact-active-class=""
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <BaseButton to="/posts/new" size="sm">글쓰기</BaseButton>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  /* 챗봇(50)·모달(100)보다 아래. 모달이 열렸는데 헤더가 그 위를 덮으면 안 된다. */
  z-index: 10;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

/* 높이를 고정하지 않는다. 패딩이 높이를 정하므로 글꼴이 커져도 안 잘린다. */
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  max-width: var(--container-width);
  margin: 0 auto;
  padding: 18px var(--space-5);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  text-decoration: none;
}

/* 로고 마크 — 파란 라운드 스퀘어 안에 흰 점 */
.brand-mark {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 9px;
  background: var(--color-primary);
  /* 가운데 흰 점을 배경으로 그린다. 자식 엘리먼트를 하나 더 두지 않으려는 것. */
  background-image: radial-gradient(circle at center, #fff 0 4.5px, transparent 4.5px);
}

.brand-name {
  font-size: 20px;
  font-weight: 800;
  color: var(--color-ink);
}

.brand-area {
  margin-left: 2px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 700;
  /* 🔴 없으면 좁은 폭에서 '서'/'울'이 두 줄로 쪼개진다. */
  white-space: nowrap;
}

.nav {
  display: flex;
  align-items: center;
  gap: 30px;
  min-width: 0;
}

.nav-link {
  color: var(--color-text-weaker);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--transition);
}

.nav-link:hover {
  color: var(--color-text);
}

/* 현재 위치 */
.nav-link.is-current {
  color: var(--color-ink);
  font-weight: 700;
}

.nav-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 4px;
  border-radius: var(--radius-sm);
}

/* 좁은 화면 — 메뉴가 넘치면 가로로 스크롤시킨다.
   시안은 데스크톱 전용이지만, 메뉴가 줄바꿈되며 헤더가 두 줄로 터지는 것보다는 낫다. */
@media (max-width: 900px) {
  .header-inner {
    gap: var(--space-2);
    padding: 12px var(--space-3);
  }

  .nav {
    gap: var(--space-3);
    overflow-x: auto;
    /* 스크롤바가 메뉴 글자를 가리지 않게 */
    padding-bottom: 2px;
    scrollbar-width: none;
  }

  .nav::-webkit-scrollbar {
    display: none;
  }

  .brand-area {
    display: none;
  }
}
</style>
