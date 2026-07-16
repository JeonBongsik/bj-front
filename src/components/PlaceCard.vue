<script setup>
// 장소 카드 하나
//
// 🔴 이 컴포넌트의 요점은 "필드가 비어 있는 게 정상"이라는 것이다. 실측:
//   - tel  : 축제공연행사를 뺀 6개 카테고리 전 레코드가 빈 문자열
//   - addr1: 여행코스 51건 전부 빈 문자열
//   - addr2: 절반 이상 빈 문자열
// null이 아니라 ""다. 따라서 v-if는 "값이 있을 때만 그린다"로 쓴다.
// 장소 데이터에 overview(설명)는 아예 없다 — 이미지·이름·주소·전화가 전부다.
//
// 시안 기준 카드 본문은 title + addr1 한 줄이 전부다. tel은 상세 팝업에서만 쓴다
// (어차피 카드에 띄워봐야 거의 모든 레코드가 빈 문자열이라 자리만 차지한다).
import { computed } from 'vue'
import { formatAddress } from '../utils/formatAddress'
import PlaceImage from './PlaceImage.vue'
import HighlightText from './HighlightText.vue'

const props = defineProps({
  // /api/locations 레코드 하나
  place: { type: Object, required: true },
  // 이미지 높이(px). 시안 그리드는 158px.
  // 🔴 홈 캐러셀(Track D)이 다른 치수로 쓰므로 하드코딩하지 않는다.
  imageHeight: { type: Number, default: 158 },

  // 강조할 검색어. 목록 화면만 넘기고 홈 캐러셀은 넘기지 않는다(검색이 없으므로).
  keyword: { type: String, default: '' },
})

// 카드 클릭 → 상세 모달. 모달을 띄우는 건 목록 화면의 일이다.
defineEmits(['select'])

// 검색 필터와 같은 함수를 쓴다. 카드에 보이는 주소는 반드시 검색으로도 잡혀야 한다.
const address = computed(() => formatAddress(props.place))
</script>

<template>
  <!-- 🔴 button이어야 한다. div에 @click을 다는 것과 다르다 —
       button은 키보드 Enter/Space로 눌리고 스크린리더가 "버튼"으로 읽는다.
       카드 전체가 하나의 누를 수 있는 대상이다. -->
  <button type="button" class="card" @click="$emit('select', place)">
    <PlaceImage
      :src="place.firstimage"
      :alt="place.title"
      :category="place.category"
      :height="imageHeight"
    />

    <div class="body">
      <!-- 🔴 제목과 주소 둘 다 강조한다. 검색이 둘 다 보고 거르므로(PlaceListView),
           제목만 칠하면 주소가 맞아서 걸린 카드가 "왜 떴는지" 알 수 없다. -->
      <h3 class="title tight"><HighlightText :text="place.title" :keyword="keyword" /></h3>

      <!-- 주소가 없는 카드가 정상이다 (여행코스는 전부 없음) -->
      <p v-if="address" class="meta"><HighlightText :text="address" :keyword="keyword" /></p>
    </div>
  </button>
</template>

<style scoped>
/* 🔴 카드에 껍데기가 없다 — 테두리·그림자·배경·안쪽 패딩 전부.
   시안의 장소 카드는 화면 01(홈 캐러셀)·06(목록 그리드) 둘 다 "이미지 + 그 아래
   흰 배경 위 캡션"이 전부다. 예전에 여기 있던 흰 카드 껍데기는 시안에 없던 것이고,
   홈이 시안과 달라 보이던 두 번째 원인이었다. 모서리는 PlaceImage가 스스로 깎는다. */
.card {
  /* button의 기본 스타일을 지운다 */
  width: 100%;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;

  display: flex;
  flex-direction: column;
  /* button에는 브라우저 UA 스타일시트가 align-items: flex-start를 건다.
     보통은 무의미하지만 display: flex를 주는 순간 교차축 정렬로 살아나서
     .body가 카드 폭만큼 늘어나지 않고 내용 너비(fit-content)로 줄어든다. */
  align-items: stretch;
  transition: transform var(--transition);
}

/* 시안: 카드 hover는 살짝 떠오른다. 그림자는 없다 — 껍데기가 없으니 띄울 판도 없다. */
.card:hover {
  transform: translateY(-5px);
}

.card:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* 시안: 이미지와 제목 사이 12~13px. 좌우 패딩은 없다 — 캡션이 이미지와 왼쪽을 맞춘다. */
.body {
  padding: 12px 0 0;
}

/* 제목이 길어도 두 줄에서 끊어 카드 높이를 고르게 유지한다. */
.title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--color-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 시안 기준 주소는 한 줄 말줄임 */
.meta {
  margin: 5px 0 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-muted);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
