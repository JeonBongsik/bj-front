<script setup>
// 장소 캐러셀 — 홈에서 공공데이터 장소를 가로로 훑어보는 줄
//
// 그리드(PlaceListView)와 달리 홈은 "몇 개만 맛보기"가 목적이라 가로 스크롤로 둔다.
// 스크롤 자체는 CSS(overflow-x)가 하고, 화살표는 그 위에 얹은 편의 장치다.
// 🔴 화살표를 JS 없이 못 만든다고 해서 스크롤까지 JS로 옮기지 말 것 —
// 트랙패드·터치·키보드는 지금도 네이티브 스크롤로 동작하고 그게 더 부드럽다.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PlaceCard from './PlaceCard.vue'

const props = defineProps({
  // /api/locations 레코드 배열
  places: { type: Array, default: () => [] },
})

defineEmits(['select'])

// 시안 캐러셀 카드 치수. 그리드 카드(158px)와 다르므로 PlaceCard에 prop으로 넘긴다.
const CARD_IMAGE_HEIGHT = 186

// 화살표 한 번에 카드 두 장. 한 장씩이면 100건을 넘기는 데 너무 오래 걸리고,
// 화면 폭(4장)만큼 넘기면 방금 본 카드가 통째로 사라져 맥락을 잃는다.
const SCROLL_STEP = 552

const rail = ref(null)
const atStart = ref(true)
const atEnd = ref(false)

/**
 * 화살표를 비활성화할 시점을 판단한다.
 * 끝에 닿았는데도 화살표가 눌리면 아무 일도 안 일어나 고장으로 보인다.
 */
function updateEdges() {
  const el = rail.value
  if (!el) return

  // scrollLeft는 소수점으로 떨어질 수 있어(브라우저 확대·서브픽셀) 정확히 0이나
  // 최대값이 되지 않는다. 1px 여유를 두지 않으면 끝까지 밀어도 화살표가 안 꺼진다.
  const max = el.scrollWidth - el.clientWidth
  atStart.value = el.scrollLeft <= 1
  atEnd.value = el.scrollLeft >= max - 1
}

/**
 * @param {number} direction -1이면 왼쪽, 1이면 오른쪽
 */
function scrollByStep(direction) {
  // behavior: 'smooth'는 style.css의 prefers-reduced-motion 블록이 auto로 덮는다.
  rail.value?.scrollBy({ left: direction * SCROLL_STEP, behavior: 'smooth' })
}

// 목록이 늦게 도착하므로(로딩 → 데이터) 데이터가 바뀔 때마다 다시 잰다.
// nextTick 없이 재면 아직 카드가 안 그려져 scrollWidth가 0이고 오른쪽 화살표가 꺼진 채로 남는다.
watch(
  () => props.places,
  async () => {
    // 🔴 목록이 바뀌면 맨 앞으로 되돌린다.
    // 홈에서 관광지를 한참 오른쪽으로 밀어놓고 문화시설 칩을 누르면, 스크롤 위치가 그대로
    // 남아 새 목록의 중간부터 보인다. 사용자는 칩을 눌렀을 뿐인데 첫 장을 못 본다.
    // behavior를 안 주면 CSS의 scroll-behavior: smooth를 타서 새 목록이 주르륵 되감긴다.
    rail.value?.scrollTo({ left: 0, behavior: 'instant' })

    await nextTick()
    updateEdges()
  },
)

// 창 크기가 바뀌면 clientWidth가 달라져 "끝에 닿았는지"의 답도 달라진다.
onMounted(() => {
  updateEdges()
  window.addEventListener('resize', updateEdges)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateEdges)
})
</script>

<template>
  <div class="carousel">
    <!-- 🔴 화살표는 마우스 편의 장치다. 키보드·스크린리더 사용자는 카드로 직접 Tab해서
         가고, 브라우저가 알아서 스크롤해 준다. 그래서 화살표를 포커스 순서에서 빼
         카드 앞에 버튼 두 개가 끼어드는 걸 막는다. -->
    <button
      type="button"
      class="arrow arrow-left"
      aria-hidden="true"
      tabindex="-1"
      :disabled="atStart"
      @click="scrollByStep(-1)"
    >
      ‹
    </button>

    <button
      type="button"
      class="arrow arrow-right"
      aria-hidden="true"
      tabindex="-1"
      :disabled="atEnd"
      @click="scrollByStep(1)"
    >
      ›
    </button>

    <ul ref="rail" class="rail" @scroll.passive="updateEdges">
      <li v-for="place in places" :key="place.id" class="item">
        <PlaceCard
          :place="place"
          :image-height="CARD_IMAGE_HEIGHT"
          @select="$emit('select', place)"
        />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.carousel {
  position: relative;
}

.rail {
  list-style: none;
  margin: 0;
  /* 카드가 hover로 5px 떠오르고 그림자를 드리우므로 위아래 여백이 없으면 잘린다. */
  padding: 4px 2px 8px;
  display: flex;
  gap: var(--space-3);
  overflow-x: auto;
  scroll-behavior: smooth;

  /* 스크롤바를 숨긴다. 화살표가 스크롤 수단을 이미 보여주고 있고,
     시안에도 스크롤바가 없다. 스크롤 자체는 그대로 동작한다. */
  scrollbar-width: none;
}

.rail::-webkit-scrollbar {
  display: none;
}

.item {
  flex: none;
  width: 262px;
}

/* 🔴 카드 높이를 고정한다. 안 그러면 칩으로 카테고리를 바꿀 때 섹션이 위아래로 출렁인다.
   여행코스는 addr1이 51건 전부 빈 문자열이라 PlaceCard의 주소 줄이 통째로 빠지고
   카드가 그만큼 낮아진다. rail 높이는 가장 큰 카드가 정하므로, 여행코스를 오갈 때마다
   아래 섹션 전체가 밀려 올라갔다 내려온다.

   272px = 이미지 186 + 본문 패딩 12 + 제목 2줄 47.6(17px × 1.4 × 2) + 주소 여백 5
         + 주소 1줄 21(14px × 1.5). 즉 "가장 꽉 찬 카드"의 높이다.
   브라우저 실측으로 확인: 제목 1줄 248 / 제목 2줄 272.

   캐러셀이 이미지 높이(186px)를 정하는 것과 같은 이유로 이 치수도 캐러셀의 결정이다 —
   그리드(PlaceListView)는 다른 높이를 쓴다.
   🔴 PlaceCard의 폰트·패딩이 바뀌면 이 숫자도 반드시 다시 재야 한다. 안 재면 카드 밑에
   죽은 여백이 남거나(너무 큼) 텍스트가 잘린다(너무 작음). 둘 다 조용히 일어난다. */
.item :deep(.card) {
  min-height: 272px;
}

/* 🔴 PlaceCard의 주소 줄이 --color-text-muted(#8b95a1)라 흰 카드 위에서 3.04:1이다.
   기준(4.5:1) 미달이라 100%에서 흐릿하게 뭉개져 보인다.
   PlaceCard는 Phase 0 소유라 고칠 수 없어 캐러셀 안에서만 덮는다 —
   같은 문제가 PlaceListView의 그리드에도 그대로 있으므로 Phase 0에 보고해 뒀다.
   특정도: `.item :deep(.meta)`(0,2,0) > PlaceCard의 `.meta`(0,1,0)라
   번들러의 CSS 삽입 순서와 무관하게 이긴다. */
.item :deep(.meta) {
  color: var(--color-text-weak);
  font-weight: 600;
}

.arrow {
  position: absolute;
  /* 이미지(186px)의 세로 중앙쯤. 카드 아래 텍스트까지 포함한 중앙에 두면
     화살표가 제목 위에 얹혀 가린다. */
  top: 84px;
  z-index: 2;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
  color: var(--color-text-weak);
  font: inherit;
  font-size: 20px;
  cursor: pointer;
  transition:
    background var(--transition),
    opacity var(--transition);
}

.arrow-left {
  left: -14px;
}

.arrow-right {
  right: -14px;
}

.arrow:hover:not(:disabled) {
  background: var(--color-fill);
}

/* 끝에 닿으면 흐려진다. display: none으로 지우면 남은 화살표가 옆으로 튀어
   레이아웃이 흔들린다. */
.arrow:disabled {
  opacity: 0;
  cursor: default;
  /* 안 보이는 버튼이 클릭을 먹지 않게 */
  pointer-events: none;
}

/* 화살표가 컨테이너 밖으로 14px 나가 있어 좁은 화면에서는 잘린다.
   터치 기기에서는 어차피 손가락으로 밀므로 숨긴다. */
@media (max-width: 900px) {
  .arrow {
    display: none;
  }
}
</style>
