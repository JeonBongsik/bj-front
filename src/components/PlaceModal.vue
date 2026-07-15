<script setup>
// 장소 상세 모달 — 내용만 담는다. 행동(ESC·딤 클릭·포커스·스크롤락)은 BaseModal이 한다.
//
// 🔴 상세 API가 없다. 목록이 이미 가진 레코드를 그대로 받는다 — 추가 호출이 0이다.
// 그리고 overview(설명) 필드가 아예 없다. 응답 12개 필드가 전부이고
// 그중 화면에 쓸 만한 건 이미지·이름·주소·전화·좌표뿐이다.
// 없는 걸 채우려 하지 말 것.
//
// 시안 07번 화면: 썸네일 + 카테고리 뱃지 + 제목 + 주소(마커 아이콘) + 지도.
import { computed } from 'vue'
import { MapPin, Phone } from '@lucide/vue'
import { formatAddress } from '../utils/formatAddress'
import { getCategoryByName } from '../constants/categories'
import { getImageLicenseLabel } from '../constants/imageLicense'
import BaseModal from './BaseModal.vue'
import BaseBadge from './BaseBadge.vue'
import PlaceImage from './PlaceImage.vue'
import PlaceMap from './PlaceMap.vue'

const props = defineProps({
  // 선택된 장소. null이면 닫힌 상태다.
  place: { type: Object, default: null },
})

defineEmits(['close'])

const address = computed(() => (props.place ? formatAddress(props.place) : ''))

// 🔴 화면에는 label, API에는 category.
// 레코드가 들고 있는 category는 API 요청값('축제공연행사')이므로 그대로 띄우면 안 된다.
// 사용자에게 보여줄 이름은 '축제·행사'다. 매핑에 없는 값이면 원본을 그대로 쓴다.
const categoryLabel = computed(
  () => getCategoryByName(props.place?.category)?.label ?? props.place?.category ?? '',
)

// 이미지 출처 표기. 기능 명세서의 라이선스 근거다.
// cpyrhtDivCd는 firstimage와 1:1로 대응하므로(실측 불일치 0건)
// 이미지가 없으면 이 문구도 자연히 사라진다.
const licenseLabel = computed(() => getImageLicenseLabel(props.place?.cpyrhtDivCd))
</script>

<template>
  <BaseModal :open="place !== null" :label="place?.title ?? ''" @close="$emit('close')">
    <!-- place가 null이면 BaseModal이 아무것도 그리지 않으므로 여기는 안전하다 -->
    <div v-if="place" class="content">
      <!-- 썸네일과 라이선스 문구는 한 덩어리다. 문구가 없을 때도 아래 간격이
           흔들리지 않도록 둘을 함께 감싸고 바깥에서 한 번만 띄운다. -->
      <div class="thumb">
        <PlaceImage
          :src="place.firstimage"
          :alt="place.title"
          :category="categoryLabel"
          :height="180"
        />

        <!-- 이미지가 있을 때만 뜬다 -->
        <p v-if="licenseLabel" class="license">이미지 저작권: {{ licenseLabel }}</p>
      </div>

      <BaseBadge tone="blue">{{ categoryLabel }}</BaseBadge>

      <!-- 닫기 버튼과 겹치지 않게 오른쪽을 비워 둔다 -->
      <h2 class="title tight">{{ place.title }}</h2>

      <!-- 주소 없는 장소가 정상이다 (여행코스 51건 전부 빈 문자열) -->
      <p v-if="address" class="fact">
        <MapPin class="fact-icon" :size="15" aria-hidden="true" />
        <span>{{ address }}</span>
      </p>

      <!-- 전화가 있는 쪽이 예외다 (축제공연행사를 뺀 6개 카테고리는 전 레코드가 빈 문자열) -->
      <p v-if="place.tel" class="fact">
        <Phone class="fact-icon" :size="15" aria-hidden="true" />
        <span>{{ place.tel }}</span>
      </p>

      <!-- 🔴 mapy=위도, mapx=경도. 순서를 바꾸면 마커가 서울 밖으로 나간다.
           key를 주는 이유: 모달을 닫지 않고 다른 장소로 바뀌어도
           Leaflet 인스턴스를 재사용하지 않고 새로 만들게 강제한다. -->
      <PlaceMap
        :key="place.contentid"
        class="map"
        :mapx="place.mapx"
        :mapy="place.mapy"
        :title="place.title"
      />
    </div>
  </BaseModal>
</template>

<style scoped>
/* 시안: 팝업 안쪽 여백 22px */
.content {
  padding: var(--space-4) var(--space-4) var(--space-4);
}

/* PlaceImage는 자체 --radius-card를 갖는다. 시안의 썸네일도 16px 라운드라
   여기서는 덮지 않고 그대로 쓴다. (카드 안에서는 PlaceCard가 0으로 덮는다) */
.thumb {
  margin-bottom: var(--space-3);
}

.license {
  margin: var(--space-2) 0 0;
  color: var(--color-text-faint);
  font-size: 11px;
  font-weight: 500;
}

.title {
  /* 시안 23px/800 */
  margin: var(--space-2) 0 var(--space-2);
  font-size: 23px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-ink);
  /* 우상단 닫기 버튼 자리를 비워 둔다 */
  padding-right: var(--space-4);
}

/* 주소·전화 한 줄. 아이콘 + 텍스트 */
.fact {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin: 0 0 var(--space-2);
  color: var(--color-text-weaker);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  /* 긴 주소가 모달 밖으로 삐져나가지 않게 */
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.fact-icon {
  /* 텍스트 첫 줄의 광학 중심에 맞춘다 */
  flex: none;
  margin-top: 2px;
  color: var(--color-primary);
}

.map {
  margin-top: var(--space-3);
}
</style>
