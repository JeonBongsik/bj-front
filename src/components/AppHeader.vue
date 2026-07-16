<script setup>
// 전역 헤더 (GNB) — 시안 공통 네비게이션
//
// 좌: 로고 + "서울" 뱃지 / 중앙: 수다방 + 공공데이터 7종 / 우: 글쓰기
//
// 홈 메뉴는 두지 않는다. 좌측 로고가 곧 홈 링크다.
//
// 🔴 메뉴는 두 축이 섞여 있는 게 아니다. 순서에 의미가 있다.
//   - 맨 앞 '수다방' = 커뮤니티(사용자가 글을 쓰는 곳, /posts)
//   - 그 뒤 7종     = 공공데이터 조회 전용(/places/:contentTypeId)
// 이 둘을 UI에서 섞지 않는 것이 시안 IA의 핵심이다.
import { useRoute } from 'vue-router'
import { Bed, Bike, Compass, Landmark, MessageCircle, Route, ShoppingBag, Ticket } from '@lucide/vue'
import BaseButton from './BaseButton.vue'
import { CATEGORIES } from '../constants/categories'

const route = useRoute()

// 메뉴 아이콘. contentTypeId로 찾는다 — label은 표시용이라 바뀔 수 있지만 id는 불변이다.
//
// 🔴 이 표가 categories.js가 아니라 여기 있는 이유: 아이콘은 데이터가 아니라 헤더의 표현이다.
// categories.js는 "라우트 ↔ API 요청값" 매핑의 단일 출처이고, 거기에 Vue 컴포넌트를
// 끌어들이면 그 파일을 import 하는 목업·API 계층까지 lucide에 묶인다.
//
// 🔴 고르는 기준은 "뜻이 맞는가"만이 아니라 "잉크량이 옆 아이콘과 같은가"다.
// 18px에서 아이콘은 그림이 아니라 실루엣으로 읽힌다. 게다가 여덟 개가 전부 파란색이라
// 획이 많은 아이콘 하나가 혼자 진해 보이면서 줄이 울퉁불퉁해진다.
// 그래서 도형이 흩어진 것들을 전부 뺐다 (PartyPopper는 도형 9개짜리 색종이였다).
const NAV_ICON = {
  12: Compass, // 관광지 — 명소를 찾아 나서는 쪽
  14: Landmark, // 문화시설 — 기둥 있는 건물, 박물관·미술관의 통용 기호다
  15: Ticket, // 축제·행사 — 축제도 공연도 표를 끊는다. 색종이는 축제만 뜻했다
  25: Route, // 여행코스 — 이어진 경로
  28: Bike, // 레포츠
  32: Bed, // 숙박
  38: ShoppingBag, // 쇼핑
}

// 공공데이터 카테고리 7종 전부. 목록·순서·표시명 모두 categories.js를 따른다.
// 여기서 label을 새로 정하지 않는 이유: 홈 카테고리 칩·목록 화면 제목과 표기가 어긋나면 안 된다.
// (label은 표시용일 뿐이고 API 요청값은 category다. 15번이 '축제·행사'/'축제공연행사'로 갈리는 게 그 예.)
const PLACE_NAV = CATEGORIES.map((category) => {
  const to = `/places/${category.contentTypeId}`
  return {
    to,
    label: category.label,
    icon: NAV_ICON[category.contentTypeId],
    match: (path) => path === to,
  }
})

// 🔴 RouterLink의 active-class를 쓰지 않고 경로로 직접 판정한다.
// vue-router의 active 판정은 문자열 접두사가 아니라 matched route record 기준이다.
// 우리 라우트는 평면이라(/posts와 /posts/:id가 부모-자식이 아니다) to="/posts" 링크가
// /posts/new·/posts/42에서 active로 잡히지 않는다. 그대로 두면 글 상세·작성 화면에서
// GNB 강조가 통째로 꺼진다 — 정작 수다방을 가장 많이 쓰는 화면들이다.
const NAV = [
  // 글 목록·상세·작성·수정은 전부 '수다방' 안이다.
  {
    to: '/posts',
    label: '수다방',
    icon: MessageCircle,
    match: (path) => path === '/posts' || path.startsWith('/posts/'),
  },
  ...PLACE_NAV,
]
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink to="/" class="brand" aria-label="로컬허브 홈">
        <!-- 🔴 '허브'와 '로컬' 사이에 줄바꿈·공백을 넣지 말 것.
             둘 다 inline이라 사이의 개행이 공백 한 칸으로 살아나 '로컬 허브'로 벌어진다. -->
        <span class="brand-name tight">로컬<span class="brand-hub">허브</span></span>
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
          <!-- 아이콘은 글자를 보조할 뿐이라 읽어줄 게 없다.
               링크 이름은 아래 label이 이미 제공한다. 바탕까지 통째로 숨긴다.

               🔴 색을 아이콘이 아니라 바탕에 채우는 이유:
               lucide는 fill="none" 전제로 그린 선 그림이라 속을 채우면 도형이 깨진다.
               (Bed는 없던 삼각형이 차고 Route는 열린 S자가 닫히며 얼룩이 생긴다) -->
          <span class="nav-disc" aria-hidden="true">
            <!-- stroke-width는 lucide 기본값이 2다. 18px에서 2는 굵어서 뭉툭해 보인다. -->
            <component :is="item.icon" :size="18" :stroke-width="1.75" />
          </span>
          <span class="nav-label">{{ item.label }}</span>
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

.brand-name {
  font-size: 25px;
  font-weight: 800;
  color: var(--color-ink);
}

/* 🔴 로고에서 파랑을 지고 있던 건 원래 왼쪽 마크(파란 라운드 스퀘어 안에 흰 점)였다.
   그 마크를 걷어냈으므로 브랜드색을 글자가 이어받는다 — 안 그러면 헤더 로고에서
   파랑이 통째로 사라져 '서울' 뱃지만 파란 섬처럼 뜬다.
   덤으로 이름 자체가 로고가 된다: 도형 하나 없이 '로컬'과 '허브'의 색 대비만으로
   두 낱말이 갈린다.

   --color-primary(#3182f6)는 흰 배경에서 3.71:1이라 본문 크기에는 미달이고
   그래서 HomeView의 .eyebrow(17px)는 primary-strong을 쓴다. 하지만 여기는
   25px/800이라 WCAG의 '큰 텍스트'(18.66px 이상 굵게)에 해당해 기준이 3:1로 내려간다.
   브랜드색 원본을 그대로 쓸 수 있는 몇 안 되는 자리다. */
.brand-hub {
  color: var(--color-primary);
}

.brand-area {
  margin-left: 2px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font-size: 14px;
  font-weight: 700;
  /* 🔴 없으면 좁은 폭에서 '서'/'울'이 두 줄로 쪼개진다. */
  white-space: nowrap;
}

/* 항목이 8개라 데스크톱에서도 폭이 빠듯하다.
   넘칠 땐 줄바꿈으로 헤더가 두 줄로 터지는 대신 가로로 스크롤시킨다. */
.nav {
  display: flex;
  align-items: center;
  gap: 22px;
  min-width: 0;
  overflow-x: auto;
  /* 🔴 세로 여백은 hover 확대를 담기 위한 것이다.
     overflow-x: auto면 overflow-y도 visible에서 auto로 계산되므로(CSS 규칙),
     이 여백이 없으면 커진 메뉴의 위아래가 .nav 경계에서 잘린다. */
  padding: 5px 0;
  scrollbar-width: none;
}

.nav::-webkit-scrollbar {
  display: none;
}

/* 아이콘 위, 글자 아래로 쌓는다. */
.nav-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  color: var(--color-ink);
  font-size: 17px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color var(--transition),
    transform var(--transition);
}

.nav-link:hover {
  transform: scale(1.12);
}

/* 현재 위치 — 글자가 검정에서 파랑으로 */
.nav-link.is-current {
  color: var(--color-primary);
  font-weight: 700;
}

/* 아이콘이 놓인 자리를 우리 파랑으로 채운다.
   🔴 color를 여기서 정하는 이유: lucide의 stroke가 currentColor라
   아이콘이 이 바탕의 color를 물려받는다. 아이콘 자신에게 color를 주면
   아래 is-current의 흰색을 덮어버려 현재 메뉴에서 아이콘이 파란 바탕에
   파란색으로 묻힌다. */
.nav-disc {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 50%;
  background: var(--color-primary-weak);
  color: var(--color-primary);
  transition:
    background-color var(--transition),
    color var(--transition);
}

/* 현재 메뉴는 바탕과 아이콘이 뒤집힌다 — 글자만으로 주던 신호를 아이콘도 같이 준다. */
.nav-link.is-current .nav-disc {
  background: var(--color-primary);
  color: #fff;
}

.nav-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 4px;
  border-radius: var(--radius-sm);
}

/* 좁은 화면 — 메뉴에 폭을 더 내주기 위해 간격과 뱃지를 덜어낸다. */
@media (max-width: 900px) {
  .header-inner {
    gap: var(--space-2);
    padding: 12px var(--space-3);
  }

  .nav {
    gap: var(--space-3);
  }

  .brand-area {
    display: none;
  }
}
</style>
