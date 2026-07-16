<script setup>
// 홈 — 히어로(문구 + 자치구 카토그램 + 카테고리 칩) / 장소 캐러셀 / 방금 올라온 글
//
// 두 축이 한 화면에 같이 있지만 서로 다른 기능이라는 걸 레이아웃으로도 드러낸다:
//   - 커뮤니티(수다방) : 카토그램, 방금 올라온 글  → /posts
//   - 공공데이터       : 카테고리 칩, 장소 캐러셀   → /places/:contentTypeId
// 카토그램이 커뮤니티 쪽인 이유는 집계 대상이 장소가 아니라 게시글이기 때문이다.
//
// 🔴 이 화면은 흰 종이 한 장이다. 시안 화면 01은 nav·히어로·캐러셀·글목록이 전부
// background:#fff이고 섹션은 padding으로만 나뉜다. 예전에 여기 있던 .panel(회색 위에
// 뜬 흰 카드 4장 + 16px 고랑)은 시안에 없던 구조라 걷어냈다 — 토큰이 전부 맞는데도
// 화면이 시안과 달라 보이던 원인이 그거였다. --color-bg는 홈에서 보이면 안 된다.
import { computed, ref } from 'vue'
import { CATEGORIES, getCategoryByName } from '../constants/categories'
import { getDistrictTone } from '../constants/districts'
import { fetchPosts } from '../api/posts'
import { fetchLocations } from '../api/locations'
import { useAsync } from '../composables/useAsync'
import { formatRelativeTime } from '../utils/postTime'
import AsyncState from '../components/AsyncState.vue'
import BaseBadge from '../components/BaseBadge.vue'
import BaseButton from '../components/BaseButton.vue'
import DistrictCartogram from '../components/DistrictCartogram.vue'
import PlaceCarousel from '../components/PlaceCarousel.vue'
import PlaceModal from '../components/PlaceModal.vue'

// 홈에 띄울 최신 게시글 수. 전체 목록은 /posts가 담당한다.
const LATEST_POST_COUNT = 4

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
//
// 화면에 그대로 찍을 문자열까지 여기서 만들어 둔다. 템플릿에서 함수를 부르면
// 시각이 깨졌는지 확인하느라(v-if) formatRelativeTime을 한 줄에 두 번 부르게 된다.
const latestPosts = computed(() =>
  posts.value.slice(0, LATEST_POST_COUNT).map((post) => ({
    ...post,
    // 네 자리를 넘는 글이 있다. 1,204처럼 끊어야 읽힌다.
    views: post.viewCount.toLocaleString('ko-KR'),
    // 🔴 시각이 깨졌으면 ''이 온다(postTime.js). 템플릿이 이걸 v-if로 거른다.
    time: formatRelativeTime(post.createdAt),
  })),
)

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

// 상세 팝업에 띄울 장소. null이면 닫힌 상태다.
//
// 🔴 상세 API가 없다. 캐러셀이 이미 들고 있는 레코드를 그대로 넘기므로 추가 요청이 0이다.
// (목록 응답 12개 필드가 상세에 필요한 전부다 — PlaceListView와 똑같은 방식)
const selectedPlace = ref(null)

/**
 * 챗봇 위젯을 연다.
 *
 * 🔴 위젯의 열림 상태는 스토어가 아니라 ChatWidget 안의 ref라 여기서 직접 못 건드린다.
 * 그래서 전역 이벤트로 신호만 보내고 ChatWidget이 이걸 듣고 스스로 연다.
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
  <div class="home">
    <section class="hero">
      <div class="row">
        <div class="hero-row">
          <div class="hero-text">
            <p class="eyebrow">SEOUL · 공공데이터 기반 지역 커뮤니티</p>
            <h1 class="hero-title">서울을 아는 사람들의<br />익명 정보 광장</h1>
            <p class="hero-lead">
              회원가입 없이 자유롭게. 관광지·맛집·축제 정보를 주민과 여행자가 함께 나눕니다.
            </p>

            <div class="cta">
              <!-- 시안의 히어로 CTA는 15px/700에 높이 ≈46px다. BaseButton의 lg(54px)는
                   시안보다 확연히 크고 md(44px)가 가장 가깝다. 전역 타이포 상향으로
                   md의 글자는 17px이 됐다(높이는 그대로 44px). -->
              <BaseButton to="/posts" size="md">게시판 구경하기</BaseButton>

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
        </div>

        <!-- 시안에서 칩은 독립된 구역이 아니라 히어로 블록의 마지막 줄이다. -->
        <h2 class="sr-only">카테고리</h2>
        <!-- 🔴 링크가 아니라 버튼이다. 누르면 페이지를 옮기는 게 아니라 아래 캐러셀이 바뀐다.
             RouterLink로 두면 스크린리더가 "링크"라고 읽어 이동을 예고하는데 실제로는
             이동하지 않는다. 화면 일부를 바꾸는 조작은 button이 맞다.
             지금 눌린 칩은 aria-pressed로 알린다 — 파란색만으로는 색맹 사용자가 못 읽는다.

             🔴 시안은 칩이 8개(전체·관광지·문화시설·축제·공연·여행코스·레포츠·숙박·쇼핑·맛집)지만
             그대로 못 만든다: 맛집은 원본 JSON에 없고, '전체'는 category= 없이 조회하는
             엔드포인트가 없고, 숙박/쇼핑은 32·38로 별개 contentTypeId다.
             시안이 없는 데이터를 그린 쪽이므로 실제 7종을 따른다. -->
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
      </div>
    </section>

    <section class="showcase">
      <div class="row">
        <div class="section-head">
          <!-- 화면에는 label. API 요청값(category)이 아니다 — 15번은 '축제공연행사'로 보내지만
               사용자에게는 '축제·행사'로 보인다. -->
          <h2 class="section-title">{{ shown.label }}</h2>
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
            <PlaceCarousel :places="places" @select="selectedPlace = $event" />
          </AsyncState>
        </div>
      </div>
    </section>

    <section class="recent">
      <div class="row">
        <div class="section-head">
          <h2 class="section-title">방금 올라온 글</h2>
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
                <BaseBadge :tone="getDistrictTone(post.district)">{{ post.district }}</BaseBadge>
                <span class="post-title">{{ post.title }}</span>

                <!-- 🔴 여기 있던 '익명'을 뺐다. 인증이 없는 익명 게시판이라 네 줄이
                     예외 없이 전부 '익명'이었다 — 같은 글자가 네 번 박혀 있을 뿐
                     읽는 사람에게 아무것도 알려주지 않았다. 줄마다 달라지는 것만 남긴다.

                     🔴 조회와 시간을 한 덩어리로 묶는다. 예전에는 둘이 각자 flex 아이템이라
                     .post의 gap(16px)에 더해 각자의 min-width가 남긴 빈칸까지 벌어져
                     실제로 64~92px이 떴다. 게다가 조회수 자릿수에 따라 줄마다 달랐다.
                     이제 간격은 가운뎃점 하나로 고정이고 모든 줄이 같다. -->
                <span class="post-meta">
                  <span class="post-views">조회 {{ post.views }}</span>
                  <!-- 시각이 깨졌으면 가운뎃점만 남지 않게 통째로 뺀다 -->
                  <span v-if="post.time" class="post-time">{{ post.time }}</span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </AsyncState>
      </div>
    </section>

    <!-- 카드를 누르면 목록 화면으로 보내지 않고 여기서 바로 상세를 띄운다.
         PlaceListView와 같은 컴포넌트·같은 방식이라 두 화면의 상세가 어긋날 수 없다. -->
    <PlaceModal :place="selectedPlace" @close="selectedPlace = null" />
  </div>
</template>

<style scoped>
/* 흰 종이 한 장. 섹션마다 배경을 다시 칠하지 않는다. */
.home {
  background: var(--color-surface);
}

/* 가로 정렬만 담당한다. 세로 여백은 섹션마다 다르므로 여기서 주지 않는다
   (전역 .container는 세로 패딩이 붙어 있어 이 화면에는 쓸 수 없다). */
.row {
  width: 100%;
  max-width: var(--container-width);
  margin: 0 auto;
  padding: 0 var(--space-5);
}

/* 시안 화면 01의 히어로 세로 패딩은 56/44다. 아래쪽 44는 칩 줄과 그 밑 섹션 제목
   사이를 52px(44 + .showcase의 8)까지 벌려 놔서 24로 좁혔다 → 지금 32px. */
.hero {
  padding: 56px 0 var(--space-4);
}

.hero-row {
  display: flex;
  align-items: center;
  gap: var(--space-5);
}

.hero-text {
  flex: 1;
  /* flex 자식의 min-width 기본값은 auto라, 안의 긴 글이 줄어들기를 거부해
     카토그램을 밀어낸다. 0으로 낮춰 텍스트가 먼저 줄어들게 한다. */
  min-width: 0;
}

/* 🔴 이 화면의 흐린 글자들은 굵기가 아니라 명암비 문제였다.
   Pretendard는 정상 로드되고 굵기도 700/800이 제대로 그려지는데도 흐려 보이는 이유는
   흰 배경 위에 너무 밝은 회색·파랑을 얹었기 때문이다. 실측(WCAG 기준 4.5:1):
     .post-meta 1.95 / 카토그램 lead·범례 2.86 / .more 3.04 / 캐러셀 주소 3.04
     / .cta-chat 3.3 / .eyebrow 3.71
   굵기만 올려도 1.95:1은 여전히 안 읽힌다. 굵기와 색을 같이 올린다.
   토큰 자체는 Phase 0 소유라 건드리지 않고, 이 화면이 '어느 토큰을 쓰는지'만 바꾼다. */

.eyebrow {
  margin: 0;
  /* --color-primary(#3182f6)는 흰 배경에서 3.71:1로 미달. 한 단계 진한 파랑으로. */
  color: var(--color-primary-strong);
  font-size: 17px;
  font-weight: 800;
}

/* 🔴 .tight(-0.03em)를 안 쓴다. 시안은 h1만 -0.035em으로 더 조여져 있다. */
.hero-title {
  margin: 12px 0 0;
  font-size: 56px;
  font-weight: 800;
  line-height: 1.28;
  letter-spacing: -0.035em;
  color: var(--color-ink);
}

.hero-lead {
  max-width: 420px;
  margin: var(--space-3) 0 0;
  color: var(--color-text-weak);
  font-size: 19px;
  font-weight: 600;
  line-height: 1.65;
}

.cta {
  display: flex;
  gap: 10px;
  margin-top: 28px;
  /* 🔴 wrap이 없으면 모바일에서 페이지 전체에 가로 스크롤이 생긴다.
     두 버튼 다 white-space: nowrap이라(BaseButton도 그렇다) 줄어들기를 거부하고,
     flex 기본값 nowrap이 둘을 한 줄에 붙들어 컨테이너 밖으로 밀어낸다. */
  flex-wrap: wrap;
}

/* BaseButton size="md"와 같은 치수로 맞춘다. 나란히 선 두 버튼의 높이가 1px만 어긋나도
   눈에 띈다. BaseButton의 md가 바뀌면 여기도 같이 맞춰야 한다(위 템플릿 주석 참고). */
.cta-chat {
  height: 44px;
  padding: 0 var(--space-4);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-btn);
  background: var(--color-primary-weak);
  /* 연한 파랑 배경(#eaf2ff) 위라 --color-primary는 3.3:1로 미달한다. */
  color: var(--color-primary-hover);
  font: inherit;
  font-size: 17px;
  font-weight: 800;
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

/* 시안의 카토그램 카드는 430px다. */
.hero-visual {
  width: 430px;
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
  /* 시안: 히어로 본문과 칩 줄 사이 36px */
  margin: 36px 0 0;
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
  font-size: 16px;
  font-weight: 700;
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

.showcase {
  padding: var(--space-2) 0 var(--space-1);
}

.recent {
  padding: 28px 0 60px;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

/* 🔴 .tight(-0.03em)를 안 쓴다. 시안 h2는 -0.02em이다. */
.section-title {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-ink);
}

.more {
  /* --color-text-muted(#8b95a1)는 3.04:1로 미달. 보조 링크 느낌은 유지하면서 4.6:1로. */
  color: var(--color-text-weaker);
  font-size: 16px;
  font-weight: 800;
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
  font-size: 18px;
  font-weight: 700;
}

/* 🔴 조회·시간을 담는 한 덩어리. 예전에는 이게 각 메타 조각에 붙는 클래스였고
   조각마다 min-width로 칸을 잡아 뒀는데(조회 84px, 시간 80px), 그 칸에 남는 빈자리가
   .post의 gap(16px) 위에 그대로 얹혀 둘 사이가 64~92px까지 벌어졌다.
   칸을 없애고 하나로 묶으면 간격을 가운뎃점 하나가 정한다.

   min-width가 있던 이유(줄마다 열이 흔들린다)는 이제 성립하지 않는다.
   메타가 flex의 마지막 아이템이고 제목이 flex:1이라 이 덩어리는 저절로 오른쪽 끝에
   붙는다 — 즉 줄마다 오른쪽 변이 이미 맞는다. 안쪽에 맞출 열이 더는 없다. */
.post-meta {
  display: flex;
  align-items: center;

  /* 🔴 여기가 제일 심했다. --color-text-faint(#adb5bd)를 회색 카드(#f7f8fa) 위에 얹어
     1.95:1이었다 — 흰 종이에 흰 글씨나 다름없다. 굵기를 아무리 올려도 안 읽힌다.
     시안이 이 색을 쓰지만 시안은 명암비를 재지 않았다. 6.7:1로 올린다. */
  color: var(--color-text-weak);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  /* 폭이 같은 숫자를 쓴다. 안 그러면 '조회 1,111'과 '조회 9,999'의 폭이 미묘하게 달라
     자릿수가 같은데도 줄마다 가운뎃점 위치가 어긋난다. */
  font-variant-numeric: tabular-nums;
}

/* 조회와 시간을 잇는 가운뎃점. 수다방(PostListItem)이 메타를 '조회 N · 2일 전'으로
   잇는 그 구분자다 — 두 화면이 같은 것을 같은 방법으로 말한다.
   간격은 6+점+6 ≈ 16px로 고정이라 조회수가 몇 자리든 모든 줄이 같다. */
.post-time::before {
  content: '·';
  margin: 0 6px;
  color: var(--color-text-faint);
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

/* 히어로 2단 → 1단. 카토그램이 430px 고정이라 여기서 접지 않으면 텍스트가 뭉갠다. */
@media (max-width: 980px) {
  .hero {
    padding-top: var(--space-5);
  }

  .hero-row {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-title {
    font-size: 38px;
  }

  .hero-visual {
    width: 100%;
    min-height: 0;
  }
}

/* 좁은 화면에서 메타 세 개가 제목을 다 먹는다. 시간만 남긴다. */
@media (max-width: 640px) {
  .row {
    padding: 0 var(--space-3);
  }

  /* 34px로는 "서울을 아는 사람들의"가 한 줄에 안 들어가 '의'만 다음 줄로 떨어진다.
     <br>로 끊어 둔 두 줄이 세 줄이 되면서 의도한 리듬이 깨진다. */
  .hero-title {
    font-size: 32px;
  }

  .recent {
    padding-bottom: var(--space-5);
  }

  .post {
    padding: var(--space-3);
  }

  /* 🔴 좁은 화면에서는 조회를 접고 시간만 남긴다.
     360px 기준으로 뱃지(60) + 메타 전체(114) + gap(32)를 빼면 제목에 90px밖에 안 남아
     다섯 글자쯤에서 말줄임이 걸린다. 제목이 목록의 본론이므로 조회가 자리를 양보한다.

     선택자가 .post-views인 이유: 예전 마크업은 메타 조각이 셋이라
     `.post-meta:not(:last-child)`로 앞의 둘을 접었는데, 이제 .post-meta는 셋을 담는
     한 덩어리라 그 선택자는 아무것도 안 잡는다(항상 마지막 자식이다).

     시간만 남으면 앞의 가운뎃점은 이을 게 없어 고아가 된다. 같이 지운다. */
  .post-views {
    display: none;
  }

  .post-time::before {
    content: none;
  }
}
</style>
