<script setup>
// 장소 이미지 + 플레이스홀더 폴백
//
// firstimage가 빈 문자열인 레코드가 많다(숙박은 100건 중 24건).
// 게다가 TourAPI 이미지는 URL이 있어도 죽어 있을 수 있다.
// 사용자에게 둘은 똑같이 "사진이 없는 장소"이므로 하나의 플레이스홀더로 합친다.
import { computed, ref, watch } from 'vue'

const props = defineProps({
  // firstimage. 빈 문자열이 정상 입력이다.
  src: { type: String, default: '' },
  // 장소 title
  alt: { type: String, default: '' },
  // 플레이스홀더에 띄울 한글 카테고리명
  category: { type: String, default: '' },
  // 고정 높이(px). 시안의 그리드 카드는 158px, 캐러셀은 다른 치수를 쓴다.
  // null이면 4:3 비율로 자란다.
  height: { type: Number, default: null },
})

const failed = ref(false)
const showPlaceholder = computed(() => !props.src || failed.value)

// 🔴 이 watch를 빼면 안 된다.
// v-for에서 Vue가 컴포넌트 인스턴스를 재사용하면 이전 장소의 failed=true가 남아
// 멀쩡한 이미지가 있는 카드가 플레이스홀더로 나온다.
// 검색 필터가 붙는 5단계에서 바로 터진다.
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <!-- height를 주면 고정 높이가 aspect-ratio를 대신한다.
       둘 다 걸리면 브라우저는 height를 따르므로 aspect-ratio는 자연히 무시된다. -->
  <div class="place-image" :style="height === null ? null : { height: `${height}px` }">
    <!-- 한 화면에 카드 100장이 깔리므로 lazy는 선택이 아니라 필수 -->
    <img
      v-if="!showPlaceholder"
      :src="src"
      :alt="alt"
      class="image"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    />

    <!-- 이미지가 없거나 로드에 실패했을 때.
         빈 칸이 "깨진 것"이 아니라 "원래 없는 것"임을 드러낸다. -->
    <div v-else class="placeholder">
      <svg
        class="placeholder-icon"
        viewBox="0 0 24 24"
        width="40"
        height="40"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="M21 15l-5-5-4.5 4.5L9 12l-6 6" />
      </svg>
      <!-- 카테고리를 알면 그걸, 모르면 "이미지 없음"을 띄운다.
           빈 회색 칸만 남으면 로딩이 덜 된 것처럼 보인다. -->
      <span class="placeholder-text">{{ category || '이미지 없음' }}</span>
    </div>
  </div>
</template>

<style scoped>
/* 이미지가 있든 없든 카드 높이가 같아야 그리드가 흔들리지 않는다. */
.place-image {
  aspect-ratio: 4 / 3;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--color-fill);
}

.image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  background: var(--color-fill);
}

.placeholder-icon {
  color: var(--color-text-faint);
}

.placeholder-text {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-muted);
}
</style>
