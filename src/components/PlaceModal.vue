<script setup>
// 장소 상세 모달 — 내용만 담는다. 행동은 BaseModal이 한다.
//
// 🔴 상세 API가 없다. 목록이 이미 가진 레코드를 그대로 받는다 — 추가 호출이 0이다.
// 그리고 overview(설명) 필드가 아예 없다. 응답 12개 필드가 전부이고
// 그중 화면에 쓸 만한 건 이미지·이름·주소·전화뿐이다.
// 없는 걸 채우려 하지 말 것.
import { computed } from 'vue'
import { formatAddress } from '../utils/formatAddress'
import { getImageLicenseLabel } from '../constants/imageLicense'
import BaseModal from './BaseModal.vue'
import PlaceImage from './PlaceImage.vue'

const props = defineProps({
  // 선택된 장소. null이면 닫힌 상태다.
  place: { type: Object, default: null },
})

defineEmits(['close'])

const address = computed(() => (props.place ? formatAddress(props.place) : ''))

// 이미지 출처 표기. 기능 명세서의 라이선스 근거다.
// cpyrhtDivCd는 firstimage와 1:1로 대응하므로(실측 불일치 0건)
// 이미지가 없으면 이 문구도 자연히 사라진다.
const licenseLabel = computed(() => getImageLicenseLabel(props.place?.cpyrhtDivCd))
</script>

<template>
  <BaseModal :open="place !== null" :label="place?.title ?? ''" @close="$emit('close')">
    <!-- place가 null이면 BaseModal이 아무것도 그리지 않으므로 여기는 안전하다 -->
    <div v-if="place" class="content">
      <PlaceImage :src="place.firstimage" :alt="place.title" :category="place.category" />

      <!-- 이미지가 있을 때만 뜬다 -->
      <p v-if="licenseLabel" class="license">이미지 저작권: {{ licenseLabel }}</p>

      <div class="body">
        <p class="category">{{ place.category }}</p>
        <h2 class="title">{{ place.title }}</h2>

        <dl class="facts">
          <!-- 주소 없는 장소가 정상이다 (여행코스 51건 전부) -->
          <template v-if="address">
            <dt>주소</dt>
            <dd>{{ address }}</dd>
          </template>

          <!-- 전화가 있는 쪽이 예외다 (6개 카테고리 전 레코드가 빈 문자열) -->
          <template v-if="place.tel">
            <dt>전화</dt>
            <dd>{{ place.tel }}</dd>
          </template>
        </dl>

        <!-- 주소도 전화도 없으면 위 dl이 통째로 비므로, 빈 칸 대신 사실을 알린다 -->
        <p v-if="!address && !place.tel" class="no-facts">등록된 주소·전화 정보가 없습니다.</p>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
/* PlaceImage는 단독 사용을 전제로 자체 border-radius(4모서리 전부)를 갖는다.
   상단은 .panel이 이미 border-radius + overflow-y: auto로 클리핑하므로 중복이고,
   하단은 바로 아래 .license와 맞닿아 둥글게 깎인 채 흰 배경이 노치처럼 비친다.
   그래서 모달 안에서는 상단만 남기고 하단은 각지게 덮는다.
   PlaceCard가 0으로 덮는 것과는 요구가 다르다 — 카드는 사방이 .card 테두리
   안에서 클리핑되어 라운딩이 아예 필요 없지만, 모달은 패널 맨 위에 붙어
   상단 라운딩은 그대로 살려야 한다. */
:deep(.place-image) {
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.license {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--color-bg);
  color: var(--color-text-weak);
  font-size: 12px;
}

.body {
  padding: var(--space-3);
}

.category {
  margin: 0;
  color: var(--color-primary);
  font-size: 13px;
}

.title {
  margin: var(--space-1) 0 var(--space-3);
  font-size: 20px;
  line-height: 1.4;
  /* 닫기 버튼과 겹치지 않게 */
  padding-right: var(--space-4);
}

/* dt/dd를 라벨-값 두 열로 세운다 */
.facts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-2) var(--space-3);
  margin: 0;
}

.facts dt {
  color: var(--color-text-weak);
  font-size: 14px;
}

.facts dd {
  margin: 0;
  /* 긴 주소가 모달 밖으로 삐져나가지 않게 */
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.no-facts {
  margin: 0;
  color: var(--color-text-weak);
  font-size: 14px;
}
</style>
