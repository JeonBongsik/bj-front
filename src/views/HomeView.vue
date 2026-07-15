<script setup>
// 홈 — 히어로(문구 + 자치구 카토그램) / 카테고리 칩 / 장소 캐러셀 / 방금 올라온 글
//
// 두 축이 한 화면에 같이 있지만 서로 다른 기능이라는 걸 레이아웃으로도 드러낸다:
//   - 커뮤니티(수다방) : 카토그램, 방금 올라온 글  → /posts
//   - 공공데이터       : 카테고리 칩, 장소 캐러셀   → /places/:contentTypeId
// 카토그램이 커뮤니티 쪽인 이유는 집계 대상이 장소가 아니라 게시글이기 때문이다.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CATEGORIES, getCategoryByName } from '../constants/categories'
import { getTopicBadgeTone } from '../constants/topics'
import { fetchPosts } from '../api/posts'
import { fetchLocations } from '../api/locations'
import { useAsync } from '../composables/useAsync'
import { formatRelativeTime } from '../utils/postTime'
import AsyncState from '../components/AsyncState.vue'
import BaseBadge from '../components/BaseBadge.vue'
import BaseButton from '../components/BaseButton.vue'
import DistrictCartogram from '../components/DistrictCartogram.vue'
import PlaceCarousel from '../components/PlaceCarousel.vue'

// 홈에 띄울 최신 게시글 수. 전체 목록은 /posts가 담당한다.
const LATEST_POST_COUNT = 4

const router = useRouter()

// 캐러셀에 지금 떠 있는 카테고리.
//
// 🔴 칩은 링크가 아니라 이 자리에서 캐러셀을 갈아끼우는 버튼이다.
// /places/12로 보내버리면 사용자가 일곱 종류를 훑어보려고 홈과 목록을 일곱 번 왕복해야 한다.
// 홈에서 훑어보다가 마음에 드는 카테고리에서 '전체보기'로 넘어가는 흐름이 맞다.
const selected = ref(CATEGORIES[0])

// 카토그램과 '방금 올라온 글'이 같은 목록을 쓴다. 요청은 한 번이다.
const { data: posts, loading: postsLoading, error: postsError, run: loadPosts } = useAsync(
  fetchPosts,
  [],
)

// 카테고리별 장소 캐시. 키는 API 요청값(한글 category), 값은 요청 자체(Promise)다.
//
// 🔴 배열이 아니라 Promise를 담는 이유: 아직 도착하지 않은 요청도 캐시가 된다.
// 배열을 담으면 응답이 오기 전에 같은 카테고리를 또 부를 때 캐시에 아무것도 없어
// 요청이 두 번 나간다(칩 연타, 또는 프리페치와 칩 클릭이 겹칠 때 실제로 일어난다).
//
// 공공데이터는 조회 전용이고 세션 중에 바뀌지 않으므로 만료를 둘 이유가 없다.
// 카테고리당 최대 100건 × 7종이라 다 들고 있어도 부담되지 않는다.
const placesCache = new Map()

/**
 * 캐시를 앞에 둔 장소 조회. 두 번째부터는 네트워크를 타지 않는다.
 * @param {string} category 한글 카테고리명 (label이 아니라 API 요청값)
 * @returns {Promise<Array>} 장소 배열
 */
function fetchLocationsCached(category) {
  if (!placesCache.has(category)) {
    placesCache.set(
      category,
      // 🔴 실패한 요청을 캐시에 남기면 '다시 시도'를 눌러도 같은 에러가 영원히 되돌아온다.
      fetchLocations(category).catch((err) => {
        placesCache.delete(category)
        throw err
      }),
    )
  }

  return placesCache.get(category)
}

const {
  data: places,
  loading: placesLoading,
  error: placesError,
  run: loadPlaces,
} = useAsync(fetchLocationsCached, [])

// 🔴 스피너는 보여줄 게 하나도 없을 때만 띄운다.
//
// placesLoading을 그대로 AsyncState에 넘기면 칩을 누를 때마다 캐러셀이 통째로 사라지고
// 가운데 스피너만 남아 섹션 높이가 무너졌다가 되돌아온다. 400ms짜리 요청에도 화면이
// 크게 출렁여서 실제 대기보다 훨씬 느리게 느껴진다.
// 이미 카드가 떠 있다면 그대로 두고 조용히 바꿔치기한다.
const showPlacesSpinner = computed(() => placesLoading.value && places.value.length === 0)

// 🔴 제목은 selected가 아니라 '지금 화면에 떠 있는 카드'에서 끌어온다.
//
// 캐시에 없는 카테고리를 처음 누르면 응답이 오기까지 400ms쯤 걸리는데, 그동안 카드는
// 이전 카테고리 것이 그대로 떠 있다(스피너로 갈아치우지 않기로 했으므로).
// 이때 제목만 selected를 따라 먼저 바뀌면 "쇼핑"이라 써놓고 한강공원 사진을 보여주게 된다.
//
// 장소 레코드는 저마다 자기 category를 들고 있으므로, 제목을 카드에서 거꾸로 끌어오면
// 별도 상태 없이 제목과 카드가 항상 같은 순간에 바뀐다(같은 places를 보는 computed라
// 원리적으로 어긋날 수가 없다). 칩 하이라이트는 selected를 따라 즉시 반응하므로
// 사용자는 자기 클릭이 먹혔다는 걸 바로 안다.
//
// 목록이 비었을 때(첫 로딩·에러)는 기댈 카드가 없으니 selected로 떨어뜨린다.
const shown = computed(() => getCategoryByName(places.value[0]?.category) ?? selected.value)

// 백엔드가 최신순으로 정렬해서 주므로 앞에서 자르기만 한다. 다시 정렬하지 않는다.
const latestPosts = computed(() => posts.value.slice(0, LATEST_POST_COUNT))

/**
 * 칩을 눌러 캐러셀의 카테고리를 바꾼다.
 *
 * 🔴 API에 보내는 건 label이 아니라 category다.
 * 15번을 화면 표시명 '축제·행사'로 요청하면 에러 없이 조용히 0건이 온다.
 *
 * 칩을 빠르게 연타하면 요청이 여러 개 겹치는데, 먼저 보낸 게 나중에 도착하면
 * 엉뚱한 카테고리 사진이 박힌다. useAsync가 requestId로 낡은 응답을 버려 준다.
 *
 * @param {{ contentTypeId: string, category: string, label: string }} category
 */
function selectCategory(category) {
  // 이미 보고 있는 카테고리를 다시 누르면 목록이 깜빡이기만 한다.
  if (category.contentTypeId === selected.value.contentTypeId) return

  selected.value = category
  loadPlaces(category.category)
}

/**
 * 캐러셀 카드 클릭 시.
 *
 * 🔴 장소 상세 모달(PlaceModal)을 띄우지 않는다. 홈은 맛보기 줄이고, 모달을 띄우면
 * 사용자가 카드 하나만 보고 다시 홈에 갇힌다. 목록 화면으로 보내면 같은 카테고리를
 * 이어서 둘러볼 수 있고, 거기서 모달이 열린다.
 */
function openPlace() {
  // selected가 아니라 shown이다 — 사용자가 방금 누른 카드는 화면에 떠 있는 그 카테고리다.
  router.push(`/places/${shown.value.contentTypeId}`)
}

/**
 * 챗봇 위젯을 연다.
 *
 * 🔴 ChatWidget은 Track C 소유라 여기서 상태를 직접 건드릴 수 없고, 위젯의 열림 상태는
 * 스토어가 아니라 컴포넌트 안의 ref다. 그래서 전역 이벤트로 신호만 보낸다.
 * ChatWidget이 'localhub:chat-open'을 듣고 스스로 열어야 이 버튼이 동작한다.
 * (Track C에 리스너 추가를 요청해 둔 상태 — 그 전까지 이 버튼은 아무 일도 하지 않는다)
 */
function openChat() {
  window.dispatchEvent(new CustomEvent('localhub:chat-open'))
}

/**
 * 화면에 안 띄운 나머지 카테고리를 미리 받아 캐시에 넣는다.
 * 사용자가 칩을 누를 때쯤이면 이미 도착해 있어서 전환이 네트워크를 안 탄다.
 *
 * 🔴 한꺼번에 병렬로 쏘지 않는다. 7개를 동시에 던지면 지금 화면에 필요한 첫 요청과
 * 대역폭·커넥션을 다투게 되고, 백엔드(Render 무료 티어)도 같이 느려진다.
 * 어차피 급할 게 없는 요청이므로 하나씩 순서대로 받는다.
 *
 * 실패는 삼킨다 — 프리페치는 부가 기능이라, 안 되면 그 카테고리는 칩을 눌렀을 때
 * 평소대로 받으면 그만이다. 사용자에게 알릴 일이 아니다.
 */
async function prefetchOtherCategories() {
  for (const category of CATEGORIES) {
    if (placesCache.has(category.category)) continue

    try {
      await fetchLocationsCached(category.category)
    } catch {
      // 다음 카테고리로 넘어간다
    }
  }
}

// 라우트 파라미터가 없는 화면이라 진입 시 한 번만 부르면 된다.
// 이후 장소 목록은 칩이 캐시에서 꺼내 쓴다.
loadPosts()
loadPlaces(selected.value.category).then(() => {
  // 🔴 첫 화면이 다 그려진 다음에 시작한다. 같이 출발시키면 프리페치가 첫 요청을 밀어낸다.
  // requestIdleCallback이 없는 브라우저(사파리)에서는 그냥 바로 시작한다 —
  // 늦게 하면 좋을 뿐이지 꼭 한가할 때 해야 하는 일은 아니다.
  if (typeof requestIdleCallback === 'function') requestIdleCallback(prefetchOtherCategories)
  else prefetchOtherCategories()
})
</script>

<template>
  <div class="container">
    <section class="panel hero">
      <div class="hero-text">
        <p class="eyebrow">SEOUL · 공공데이터 기반 지역 커뮤니티</p>
        <h1 class="hero-title tight">서울을 아는 사람들의<br />익명 정보 광장</h1>
        <p class="hero-lead">
          회원가입 없이 자유롭게. 관광지·맛집·축제 정보를 주민과 여행자가 함께 나눕니다.
        </p>

        <div class="cta">
          <BaseButton to="/posts" size="lg">게시판 구경하기</BaseButton>

          <!-- 🔴 여기만 BaseButton을 안 쓴다.
               시안의 보조 CTA는 연한 파랑(tonal)인데 BaseButton에는 filled/ghost/danger뿐이고
               ghost는 회색 필이다. BaseButton은 Phase 0 소유라 변형을 추가할 수 없다.
               scoped CSS로 색만 덮는 방법도 있지만, 그러면 .variant-ghost:hover와
               특정도가 동점이라 어느 쪽이 이길지가 번들러의 CSS 삽입 순서에 달리게 된다 —
               지금은 우연히 맞아도 나중에 조용히 뒤집힌다.
               tonal 변형 추가는 Phase 0에 요청해 두고, 그때 이 버튼을 BaseButton으로 되돌린다. -->
          <button type="button" class="cta-chat" @click="openChat">챗봇한테 물어보기</button>
        </div>
      </div>

      <div class="hero-visual">
        <!-- 로딩 중에 카토그램을 그리면 25개 구가 전부 0건으로 보인다.
             그건 "아직 모른다"가 아니라 "글이 없다"는 거짓말이라 상태를 먼저 태운다. -->
        <AsyncState :loading="postsLoading" :error="postsError" @retry="loadPosts">
          <DistrictCartogram :posts="posts" />
        </AsyncState>
      </div>
    </section>

    <section class="panel">
      <h2 class="sr-only">카테고리</h2>
      <!-- 🔴 링크가 아니라 버튼이다. 누르면 페이지를 옮기는 게 아니라 아래 캐러셀이 바뀐다.
           RouterLink로 두면 스크린리더가 "링크"라고 읽어 이동을 예고하는데 실제로는
           이동하지 않는다. 화면 일부를 바꾸는 조작은 button이 맞다.
           지금 눌린 칩은 aria-pressed로 알린다 — 파란색만으로는 색맹 사용자가 못 읽는다. -->
      <ul class="chips">
        <li v-for="item in CATEGORIES" :key="item.contentTypeId">
          <button
            type="button"
            class="chip"
            :class="{ 'chip-on': item.contentTypeId === selected.contentTypeId }"
            :aria-pressed="item.contentTypeId === selected.contentTypeId"
            @click="selectCategory(item)"
          >
            {{ item.label }}
          </button>
        </li>
      </ul>
    </section>

    <section class="panel">
      <div class="section-head">
        <!-- 화면에는 label. API 요청값(category)이 아니다 — 15번은 '축제공연행사'로 보내지만
             사용자에게는 '축제·행사'로 보인다. -->
        <h2 class="section-title tight">{{ shown.label }}</h2>
        <RouterLink :to="`/places/${shown.contentTypeId}`" class="more">전체보기</RouterLink>
      </div>

      <!-- 🔴 aria-live: 칩을 눌러도 화면 아래쪽만 조용히 바뀌므로 스크린리더 사용자는
           뭔가 바뀐 걸 알 수 없다. 눌린 칩에 포커스가 남아 있어 스스로 발견하지도 못한다. -->
      <div aria-live="polite">
        <AsyncState
          :loading="showPlacesSpinner"
          :error="placesError"
          :empty="places.length === 0"
          :empty-text="`${selected.label} 정보를 불러오지 못했습니다.`"
          @retry="loadPlaces(selected.category)"
        >
          <PlaceCarousel :places="places" @select="openPlace" />
        </AsyncState>
      </div>
    </section>

    <section class="panel">
      <div class="section-head">
        <h2 class="section-title tight">방금 올라온 글</h2>
        <RouterLink to="/posts" class="more">더 볼래요 →</RouterLink>
      </div>

      <AsyncState
        :loading="postsLoading"
        :error="postsError"
        :empty="latestPosts.length === 0"
        empty-text="아직 작성된 게시글이 없습니다."
        @retry="loadPosts"
      >
        <ul class="post-list">
          <li v-for="post in latestPosts" :key="post.id">
            <RouterLink :to="`/posts/${post.id}`" class="post">
              <BaseBadge :tone="getTopicBadgeTone(post.topic)">{{ post.topic }}</BaseBadge>
              <span class="post-title">{{ post.title }}</span>

              <!-- 인증이 없는 익명 게시판이라 작성자는 항상 '익명'이다.
                   백엔드에 작성자 필드가 없다 — 지어낸 게 아니라 이게 전부다. -->
              <span class="post-meta">익명</span>
              <span class="post-meta">조회 {{ post.viewCount.toLocaleString() }}</span>
              <span class="post-meta">{{ formatRelativeTime(post.createdAt) }}</span>
            </RouterLink>
          </li>
        </ul>
      </AsyncState>
    </section>
  </div>
</template>

<style scoped>
/* 흰 판 위에 섹션을 얹는다. 배경(--color-bg)이 회색이라 판이 저절로 떠 보인다. */
.panel {
  padding: var(--space-4);
  margin-bottom: var(--space-3);
  border-radius: var(--radius-card);
  background: var(--color-surface);
}

.hero {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  padding: var(--space-5) var(--space-4);
}

.hero-text {
  flex: 1;
  /* flex 자식의 min-width 기본값은 auto라, 안의 긴 글이 줄어들기를 거부해
     카토그램을 밀어낸다. 0으로 낮춰 텍스트가 먼저 줄어들게 한다. */
  min-width: 0;
}

.eyebrow {
  margin: 0;
  color: var(--color-primary);
  font-size: 15px;
  font-weight: 700;
}

.hero-title {
  margin: 12px 0 0;
  font-size: 46px;
  font-weight: 800;
  line-height: 1.28;
  color: var(--color-ink);
}

.hero-lead {
  max-width: 420px;
  margin: var(--space-3) 0 0;
  color: var(--color-text-weaker);
  font-size: 17px;
  font-weight: 500;
  line-height: 1.65;
}

.cta {
  display: flex;
  gap: 10px;
  margin-top: 28px;
  /* 🔴 wrap이 없으면 모바일에서 페이지 전체에 가로 스크롤이 생긴다.
     두 버튼 다 white-space: nowrap이라(BaseButton도 그렇다) 줄어들기를 거부하고,
     flex 기본값 nowrap이 둘을 한 줄에 붙들어 컨테이너 밖으로 밀어낸다.
     390px에서 실측: .cta-chat의 오른쪽 끝이 474px. */
  flex-wrap: wrap;
}

/* BaseButton size="lg"와 같은 치수로 맞춘다. 나란히 선 두 버튼의 높이가 1px만 어긋나도
   눈에 띈다. BaseButton의 lg가 바뀌면 여기도 같이 맞춰야 한다(위 템플릿 주석 참고). */
.cta-chat {
  height: 54px;
  padding: 0 var(--space-5);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-btn);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.cta-chat:hover {
  background: #dbe9ff;
  color: var(--color-primary-hover);
}

.cta-chat:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.hero-visual {
  width: 472px;
  flex: none;
  /* 로딩 스피너가 떠 있는 동안 카토그램만 한 자리를 비워 둔다.
     안 그러면 데이터가 도착하는 순간 히어로 높이가 튄다. */
  min-height: 420px;
  display: flex;
  align-items: center;
}

.hero-visual > * {
  width: 100%;
}

.chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.chip {
  display: block;
  padding: 10px 18px;
  /* button의 기본 스타일을 지운다 — 안 지우면 브라우저 UA 폰트(13px Arial)가 나온다. */
  border: none;
  font: inherit;
  cursor: pointer;

  border-radius: var(--radius-input);
  background: var(--color-input-bg);
  color: var(--color-text-weak);
  font-size: 14px;
  font-weight: 600;
  transition:
    background var(--transition),
    color var(--transition);
}

.chip:hover {
  background: var(--color-primary-weak);
  color: var(--color-primary);
}

.chip:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* 아래 캐러셀에 지금 떠 있는 카테고리 */
.chip-on {
  background: var(--color-primary);
  color: #fff;
  font-weight: 700;
}

.chip-on:hover {
  background: var(--color-primary-hover);
  color: #fff;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.section-title {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  color: var(--color-ink);
}

.more {
  color: var(--color-text-muted);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.more:hover {
  color: var(--color-primary);
}

.post-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.post {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 18px 22px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-fill);
  text-decoration: none;
  transition: background var(--transition);
}

.post:hover {
  background: var(--color-primary-weak);
}

.post:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.post-title {
  flex: 1;
  /* 제목이 길면 메타를 밀어내는 대신 한 줄로 잘린다. */
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--color-ink);
  font-size: 16px;
  font-weight: 600;
}

.post-meta {
  color: var(--color-text-faint);
  font-size: 13px;
  white-space: nowrap;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* 히어로 2단 → 1단. 카토그램이 472px 고정이라 여기서 접지 않으면 텍스트가 뭉갠다. */
@media (max-width: 980px) {
  .hero {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-title {
    font-size: 34px;
  }

  .hero-visual {
    width: 100%;
    min-height: 0;
  }
}

/* 좁은 화면에서 메타 세 개가 제목을 다 먹는다. 시간만 남긴다. */
@media (max-width: 640px) {
  /* 34px로는 "서울을 아는 사람들의"가 한 줄에 안 들어가 '의'만 다음 줄로 떨어진다.
     <br>로 끊어 둔 두 줄이 세 줄이 되면서 의도한 리듬이 깨진다. */
  .hero-title {
    font-size: 28px;
  }

  .post {
    padding: var(--space-3);
  }

  .post-meta:not(:last-child) {
    display: none;
  }
}
</style>
