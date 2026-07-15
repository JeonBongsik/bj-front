<script>
// 🔴 이 상수가 <script setup>이 아니라 별도의 일반 <script>에 있는 이유:
// defineProps()는 컴파일되면 setup() 함수 바깥으로 호이스팅된다. 그래서 그 안의
// validator가 <script setup> 안에서 선언한 지역 변수를 참조하면 컴파일 에러가 난다
// ("cannot reference locally declared variables"). 일반 <script>는 모듈 스코프라
// 호이스팅된 defineProps에서도 안전하게 보인다.
const TONES = ['blue', 'orange', 'green', 'gray', 'red', 'purple']
</script>

<script setup>
// 뱃지 — 카테고리·자치구·정보성 표시를 위한 작은 칩
//
// 🔴 색만으로 의미를 전하지 않는다. 뱃지는 항상 텍스트 라벨을 동반한다.
// 색맹 사용자에게 "파란 뱃지"와 "초록 뱃지"는 같은 회색이다. 시안 A11y 메모의 요구사항.
//
// tone은 6색이 전부다. 늘리고 싶으면 style.css의 뱃지 팔레트부터 늘려야 한다.
// (Phase 0 산출물이므로 트랙에서 임의로 추가하지 말 것)
// red/purple은 자치구 권역 뱃지용으로 뒤에 추가됐다(constants/districts.js).
import { computed } from 'vue'

const props = defineProps({
  // 뱃지 색. districts.js의 getDistrictTone()이 주는 값을 그대로 넘기면 된다.
  tone: {
    type: String,
    default: 'gray',
    validator: (value) => TONES.includes(value),
  },
  // 테두리만 있는 옅은 변형. '공공데이터' 같은 정보성 표시에 쓴다.
  subtle: { type: Boolean, default: false },
})

// 모르는 tone이 들어와도 화면이 깨지지 않게 중립으로 떨어뜨린다.
// (validator는 개발 모드에서 경고만 낼 뿐 값을 막지 않는다)
const tone = computed(() => (TONES.includes(props.tone) ? props.tone : 'gray'))
</script>

<template>
  <span class="badge" :class="[`tone-${tone}`, { subtle }]">
    <slot />
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  /* 시안은 화면마다 4px 9px / 5px 11px로 갈리는데, 4px 9px 쪽이 다수(화면 02~04)라
     그걸 따른다. 토큰 스케일에 없는 값이지만 시안이 실제로 쓰는 치수다. */
  padding: 4px 9px;
  border-radius: var(--radius-chip);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
}

.tone-blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue);
}

.tone-orange {
  background: var(--badge-orange-bg);
  color: var(--badge-orange);
}

.tone-green {
  background: var(--badge-green-bg);
  color: var(--badge-green);
}

.tone-gray {
  background: var(--badge-gray-bg);
  color: var(--badge-gray);
}

.tone-red {
  background: var(--badge-red-bg);
  color: var(--badge-red);
}

.tone-purple {
  background: var(--badge-purple-bg);
  color: var(--badge-purple);
}

/* 배경을 빼고 테두리로만 구분한다. 카드 위에 얹을 때 뱃지가 너무 튀지 않게. */
.subtle {
  background: transparent;
  box-shadow: inset 0 0 0 1px currentColor;
}
</style>
