<script setup>
// 자치구 카토그램 — 게시글이 어느 구에 몰려 있는지 보여주는 홈 히어로의 오른쪽 절반
//
// 실제 지도가 아니라 카토그램이다. 서울 25개 구를 6열 격자의 타일로 추상화해
// 대략적인 위치 관계만 남기고 면적을 버렸다. 강남구와 금천구의 실제 면적 차이는
// "글이 몇 건인가"와 아무 상관이 없으므로, 면적을 살리면 오히려 색을 잘못 읽게 된다.
//
// 🔴 타일 클릭 → /posts?district=강남구 는 Track D와 Track A 사이의 계약이다.
// 쿼리 키('district')와 값(자치구 전체 이름)은 constants/districts.js가 단일 출처다.
// 여기서 '강남'처럼 줄인 이름을 보내면 게시판이 조용히 0건을 그린다.
import { computed } from 'vue'
import { RefreshCw } from '@lucide/vue'
import { DISTRICTS } from '../constants/districts'

const props = defineProps({
  // 정규화된 게시글 배열(normalize.js 출력). 로딩 중에는 빈 배열이 온다.
  posts: { type: Array, default: () => [] },
})

// 6열 격자에서 각 구가 앉는 자리. 시안의 배치를 그대로 옮겼다.
//
// 좌표를 계산으로 만들 수 없어 손으로 적는다 — 카토그램의 배치는 데이터가 아니라
// 디자인 결정이다(서울 지도를 눈으로 보고 격자에 스냅시킨 결과).
// grid-area는 1부터 세므로 CSS 값과 그대로 일치한다.
const TILE_LAYOUT = [
  { district: '은평구', column: 2, row: 1 },
  { district: '강북구', column: 3, row: 1 },
  { district: '도봉구', column: 4, row: 1 },
  { district: '노원구', column: 5, row: 1 },

  { district: '서대문구', column: 2, row: 2 },
  { district: '종로구', column: 3, row: 2 },
  { district: '성북구', column: 4, row: 2 },
  { district: '중랑구', column: 5, row: 2 },

  { district: '강서구', column: 1, row: 3 },
  { district: '마포구', column: 2, row: 3 },
  { district: '중구', column: 3, row: 3 },
  { district: '동대문구', column: 4, row: 3 },
  { district: '광진구', column: 5, row: 3 },
  { district: '강동구', column: 6, row: 3 },

  { district: '양천구', column: 1, row: 4 },
  { district: '영등포구', column: 2, row: 4 },
  { district: '용산구', column: 3, row: 4 },
  { district: '성동구', column: 4, row: 4 },
  { district: '송파구', column: 5, row: 4 },

  { district: '구로구', column: 1, row: 5 },
  { district: '동작구', column: 2, row: 5 },
  { district: '서초구', column: 3, row: 5 },
  { district: '강남구', column: 4, row: 5 },

  { district: '금천구', column: 2, row: 6 },
  { district: '관악구', column: 3, row: 6 },
]

// 🔴 색 스케일을 연속 보간이 아니라 이산 램프로 둔 이유는 A11y다.
//
// #f4f7fc → #1f6fe5를 그라디언트로 보간하면 중간쯤에 잉크색으로도 흰색으로도
// 대비 4.5:1을 못 넘기는 구간이 생긴다. 타일의 숫자는 16px 볼드라 large text가
// 아니어서 4.5:1이 필요한데, 데이터가 하필 그 구간에 떨어지면 읽기 힘든 타일이
// 조용히 생긴다. 색을 데이터가 정하므로 눈으로 잡히지도 않는다.
//
// 시안이 손으로 칠한 9색을 그대로 쓴다. 대비를 직접 계산해 전부 통과하는 걸 확인했다:
//   #f4f7fc 15.4 / #eef3fb 14.9 / #e7eefb 14.2 / #d4e2fb 12.7 / #bcd3fa 10.9
//   #93b8f7 8.2 / #6ba3f2 6.4 / #3f86ee 4.6                   ← 잉크 #191f28
//   #1f6fe5 4.7                                               ← 흰색
//
// 🔴 글자색은 시안을 따르지 않는다. 시안은 #3f86ee(종로·마포·영등포)와
// #6ba3f2(용산·송파)에 흰 글씨를 얹었는데 각각 3.6:1, 2.6:1로 기준 미달이다.
// 같은 칠에 잉크를 쓰면 4.6:1, 6.4:1로 통과하므로 잉크가 맞다 — 색은 시안 그대로,
// 글자만 읽히게 고친 것이다. 램프를 손대려면 대비를 다시 계산할 것.
const SCALE = [
  { fill: '#f4f7fc', ink: false },
  { fill: '#eef3fb', ink: false },
  { fill: '#e7eefb', ink: false },
  { fill: '#d4e2fb', ink: false },
  { fill: '#bcd3fa', ink: false },
  { fill: '#93b8f7', ink: false },
  { fill: '#6ba3f2', ink: false },
  { fill: '#3f86ee', ink: false },
  { fill: '#1f6fe5', ink: true }, // 가장 진한 단계에서만 흰 글씨가 유리하다
]

// 글이 한 건도 없는 구. 램프의 맨 아래 칸(#f4f7fc)과는 사실상 구분이 안 되는 회색이다
// — 둘의 채널 차이가 2·3·6이라 눈으로는 같은 색이다. 그래도 문제가 안 되는 이유는
// 타일이 숫자를 항상 같이 그리기 때문이다("0"이 곧 글 없음이다). 색에만 기대지 말 것.
const EMPTY_FILL = '#f2f4f6'

const TOP_RANK_COUNT = 3

/**
 * '강남구' → '강남'. 타일이 46px라 전체 이름이 안 들어간다.
 * @param {string} district 자치구 전체 이름
 * @returns {string} 타일에 쓸 짧은 이름
 */
function shortName(district) {
  // 🔴 '중구'에서 '구'를 떼면 '중'만 남아 지명이 아니게 된다. 예외로 둔다.
  return district === '중구' ? district : district.replace(/구$/, '')
}

// 구별 게시글 수. 게시글은 normalize.js를 통과했으므로 district가 항상 채워져 있지만,
// 백엔드가 나중에 우리가 모르는 구 이름을 주더라도 조용히 무시하고 25개 격자를 지킨다.
const counts = computed(() => {
  const map = new Map(DISTRICTS.map((district) => [district, 0]))

  for (const post of props.posts) {
    const current = map.get(post.district)
    if (current !== undefined) map.set(post.district, current + 1)
  }

  return map
})

// 색 스케일의 기준점. 0으로 나누는 걸 막으려고 최소 1로 둔다
// (로딩 중이거나 글이 하나도 없으면 모든 타일이 '글 없음' 색이 된다).
const maxCount = computed(() => Math.max(1, ...counts.value.values()))

// 글이 많은 순으로 정렬한 목록. HOT 뱃지와 하단 TOP3가 같은 계산을 두 번 하지 않게 한 번만 만든다.
//
// 🔴 동점일 때 순서가 흔들리면 안 된다. 새로고침할 때마다 HOT 뱃지가 다른 구로 옮겨
// 다니면 시연 중에 바로 티가 난다. 동점이면 DISTRICTS 순서(가나다순)로 고정한다.
const ranked = computed(() => {
  const entries = DISTRICTS.map((district) => ({ district, count: counts.value.get(district) }))
  return entries.filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count)
})

// TOP 1에만 HOT을 붙인다. 시안은 두 개에 붙였지만 그건 목업 숫자가 우연히 비슷했던 것이고,
// "가장 핫한 곳"이 둘이면 뱃지가 순위를 말해주지 못한다.
const hottest = computed(() => ranked.value[0]?.district ?? null)

const topDistricts = computed(() =>
  ranked.value.slice(0, TOP_RANK_COUNT).map((entry) => shortName(entry.district)),
)

/**
 * 구 하나의 타일 표시 정보를 만든다.
 * @param {string} district 자치구 전체 이름
 */
function tileOf(district) {
  const count = counts.value.get(district)

  if (count === 0) {
    return { count, fill: EMPTY_FILL, ink: false }
  }

  // ratio 1.0(=최다 게시글 구)이 인덱스 9로 넘어가므로 마지막 칸으로 잘라낸다.
  const ratio = count / maxCount.value
  const step = SCALE[Math.min(SCALE.length - 1, Math.floor(ratio * SCALE.length))]

  return { count, fill: step.fill, ink: step.ink }
}
</script>

<template>
  <section class="cartogram" aria-labelledby="cartogram-title">
    <header class="head">
      <h2 id="cartogram-title" class="title tight">지금 서울, 어디가 핫할까?</h2>
      <span class="live">실시간</span>
    </header>
    <p class="lead">올라온 게시글 위치를 자치구별로 모았어요</p>

    <div class="grid">
      <!-- 🔴 RouterLink여야 한다. div에 @click을 다는 것과 다르다 —
           키보드 Tab으로 닿고, 스크린리더가 링크로 읽고, 새 탭으로 열 수도 있다. -->
      <RouterLink
        v-for="tile in TILE_LAYOUT"
        :key="tile.district"
        :to="{ path: '/posts', query: { district: tile.district } }"
        class="tile"
        :class="{ 'tile-ink': tileOf(tile.district).ink, hot: hottest === tile.district }"
        :style="{
          gridColumn: tile.column,
          gridRow: tile.row,
          background: tileOf(tile.district).fill,
        }"
      >
        <!-- 타일 안 텍스트는 '강남 61'로 끊겨 읽히므로 링크 전체의 이름을 따로 준다.
             스크린리더 사용자에게 "강남 61"은 무슨 뜻인지 알 수 없는 조각이다. -->
        <span class="sr-only">
          {{ tile.district }} 게시글 {{ tileOf(tile.district).count }}건 보기
        </span>

        <span v-if="hottest === tile.district" class="hot-badge" aria-hidden="true">HOT</span>
        <span class="tile-name" aria-hidden="true">{{ shortName(tile.district) }}</span>
        <span class="tile-count" aria-hidden="true">{{ tileOf(tile.district).count }}</span>
      </RouterLink>

      <!-- 격자 오른쪽 아래 2×2가 비어 있다. 서울 모양이 그쪽으로 안 뻗기 때문이라
           타일이 늘어나도 계속 빌 자리다(TILE_LAYOUT 참고). 그 죽은 공간을 쓴다.
           span 2를 쓰므로 5·6열과 5·6행에 구를 새로 놓으면 여기와 겹친다.

           🔴 흰 카드 + 점선 테두리로 타일과 확실히 구분한다. 파란 칠에 숫자를 얹으면
           "게시글 0건인 구"로 읽히고, 눌러도 아무 일이 없어서 고장으로 보인다.
           이건 데이터가 아니라 주석이다.

           🔴 "매일 리셋돼요"를 뒷받침하는 코드는 어디에도 없다.
           목업은 새로고침하면 초기 상태로 돌아가고(posts.mock.js는 인메모리 배열이다),
           실제 백엔드는 SQLite라 계속 쌓인다. 자정에 도는 배치도, 스케줄러도 없다.
           이 문구는 사용자가 "그대로 넣어달라"고 정한 화면 문구다 — 리셋 코드를 찾다가
           시간 버리지 말 것. 실제로 매일 비우려면 백엔드에 배치 작업이 필요하다. -->
      <p class="note">
        <span class="note-icon" aria-hidden="true">
          <RefreshCw :size="13" :stroke-width="2.5" />
        </span>
        매일 리셋돼요!
      </p>
    </div>

    <footer class="legend">
      <div class="scale">
        <span class="scale-label">적음</span>
        <!-- 범례는 장식이 아니라 색의 뜻을 설명하는 유일한 자리다. -->
        <span class="scale-bar" aria-hidden="true" />
        <span class="scale-label">많음</span>
      </div>

      <!-- 글이 하나도 없으면 순위가 없다. 빈 "가장 핫한 곳 ·"만 남기지 않는다. -->
      <p v-if="topDistricts.length" class="top">가장 핫한 곳 · {{ topDistricts.join(' · ') }}</p>
    </footer>
  </section>
</template>

<style scoped>
.cartogram {
  width: 100%;
  padding: 20px 20px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-modal);
  background: var(--color-fill);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

/* 🔴 굵기가 800이 아니라 700이다. 한글은 라틴보다 획이 많아서 작은 크기에 800을 얹으면
   획 사이가 메워져 뭉갠다("번진" 느낌의 정체다). 카토그램은 이 페이지에서 유일하게
   "작은 크기 + 800" 조합이라 여기만 흐려 보였다.
   같은 18px에서 800 → 700으로만 낮춰도 획이 살아나는 걸 확대 비교로 확인했다.
   섹션 제목(26px)처럼 큰 글자는 800이어도 속공간이 남아 멀쩡하다 — 800은 큰 제목 전용이다. */
.title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--color-ink);
}

.live {
  padding: 4px 9px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
}

/* --color-text-muted(#8b95a1)를 회색 판(#f7f8fa) 위에 얹으면 2.86:1로 한참 미달이다.
   흐려 보이는 게 굵기 탓 같지만 실제로는 색이 너무 밝은 것이다. */
.lead {
  margin: 4px 0 var(--space-3);
  color: var(--color-text-weak);
  font-size: 16px;
  font-weight: 500;
}

.grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: 46px;
  gap: 6px;
}

/* 격자의 빈 오른쪽 아래를 채우는 안내. 타일과 같은 격자에 얹히지만 타일이 아니다. */
.note {
  grid-column: 5 / span 2;
  grid-row: 5 / span 2;
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0 6px;
  border-radius: 9px;
  /* 점선 = "이건 데이터가 아니다". 타일은 전부 채워진 파랑이라 한눈에 갈린다. */
  border: 1px dashed #cdd6e4;
  background: var(--color-surface);
  color: var(--color-text-weak);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.3;
  text-align: center;
}

.note-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--color-primary-weak);
  color: var(--color-primary-strong);
}


.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  color: var(--color-ink);
  text-decoration: none;
  transition:
    transform var(--transition),
    box-shadow var(--transition);
}

/* 가장 진한 단계에서만 흰 글씨. 나머지는 잉크색이 대비가 더 좋다(SCALE 주석 참고). */
.tile-ink {
  color: #fff;
}

.tile:hover,
.tile:focus-visible {
  transform: translateY(-6px);
  box-shadow: 0 12px 22px -8px rgba(31, 111, 229, 0.55);
  /* 떠오른 타일이 이웃 타일 아래로 파고들지 않게 한다. */
  z-index: 1;
}

.tile:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.tile-name {
  font-size: 13px;
  font-weight: 700;
  /* 서대문·영등포·동대문은 46px 타일보다 넓다. 줄바꿈되면 숫자가 밀려 나간다. */
  white-space: nowrap;
}

/* 800이 아니라 700이다 — .title과 같은 이유(작은 한글 + 800 = 뭉갬).
   숫자라 획이 단순해 800의 뭉갬이 덜하지만, 굵기를 낮춰도 눈에 띄기는 충분하다. */
.tile-count {
  font-size: 17px;
  font-weight: 700;
}

.hot-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  padding: 2px 6px;
  border-radius: var(--radius-pill);
  background: var(--color-hot);
  color: #fff;
  font-size: 11px;
  /* 800이면 11px에서 뭉갠다. 라틴 대문자라 한글만큼은 아니지만 같은 원리다. */
  font-weight: 700;
  /* 타일이 hover로 떠오를 때 뱃지가 이웃에 가리지 않게 */
  z-index: 1;
}

.legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: var(--space-3);
  /* 좁은 화면에서는 범례와 TOP3가 한 줄에 못 들어간다. 억지로 붙들면 둘 다 쥐어짜여
     "적음"이 "적/음" 두 줄로 깨진다. 자리가 없으면 TOP3를 아랫줄로 내린다. */
  flex-wrap: wrap;
}

.scale {
  display: flex;
  align-items: center;
  gap: 7px;
}

.scale-label {
  /* 11px짜리 '적음/많음'이 2.86:1이었다. 범례는 색의 뜻을 설명하는 유일한 자리라
     정작 이게 안 읽히면 카토그램 전체가 무슨 말인지 알 수 없어진다. */
  color: var(--color-text-weak);
  font-size: 13px;
  font-weight: 700;
  /* 두 글자짜리 라벨이라 줄바꿈되면 곧바로 뭉개진다. */
  white-space: nowrap;
}

/* 램프(SCALE)의 양 끝과 중간을 그대로 쓴다 — 범례가 타일 색과 다르면 범례가 거짓말이 된다.
   SCALE을 고치면 여기 세 색도 같이 고칠 것. */
.scale-bar {
  width: 76px;
  height: 8px;
  border-radius: 6px;
  background: linear-gradient(90deg, #f4f7fc, #93b8f7, #1f6fe5);
}

.top {
  margin: 0;
  color: var(--color-text-weak);
  font-size: 14px;
  font-weight: 700;
  /* 구 이름 사이에서 줄바꿈되면 "· 성\n동"처럼 지명이 쪼개진다. 통째로 아랫줄로 내린다. */
  white-space: nowrap;
}

/* 화면에서는 숨기고 스크린리더에는 읽히는 텍스트.
   display: none이나 visibility: hidden은 스크린리더에서도 사라지므로 쓸 수 없다. */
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
</style>
