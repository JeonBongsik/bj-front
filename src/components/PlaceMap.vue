<script setup>
// 장소 위치 지도 — Leaflet + OpenStreetMap 타일
//
// 🔴 좌표 축이 뒤집히기 쉬운 자리다.
//   - TourAPI: mapx = 경도(longitude), mapy = 위도(latitude)  ← 이름이 x/y라 헷갈린다
//   - Leaflet: [lat, lng] 순서
//   따라서 항상 [mapy, mapx]다. 뒤집으면 마커가 서울이 아니라 중국 어딘가에 찍힌다.
//   게다가 둘 다 문자열이므로 parseFloat()가 필요하다.
//
// Kakao가 아니라 Leaflet + OSM을 쓰는 이유: API 키·도메인 등록이 필요 없다.
// 마감 전날 키 발급이 막혀 지도가 통째로 죽는 사고 가능성이 0이다.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import L from 'leaflet'
// Leaflet은 자기 CSS 없이는 타일이 계단처럼 어긋난다. 여기서 함께 가져온다.
import 'leaflet/dist/leaflet.css'

const props = defineProps({
  // mapx = 경도. 문자열로 온다 ("126.9023658810").
  mapx: { type: String, default: '' },
  // mapy = 위도. 문자열로 온다 ("37.5382819489").
  mapy: { type: String, default: '' },
  // 마커 툴팁과 스크린리더용 장소명
  title: { type: String, default: '' },
})

const container = ref(null)
let map = null

// 🔴 원본 공공데이터에 좌표가 틀린 레코드가 섞여 있다.
// 실측(목업 651건): 레포츠의 '관악구민운동장'이 위도 19.69 / 경도 117.99 —
// 서울이 아니라 남중국해다. 유한한 숫자라서 NaN 검사로는 안 걸린다.
// 서울 권역(areacode=1) 데이터이므로 서울 밖 좌표는 우리 데이터가 아니라 원본 오류다.
// 바다 한가운데 지도를 띄우느니 좌표가 없는 것과 똑같이 취급한다.
const SEOUL_BOUNDS = { latMin: 37.4, latMax: 37.72, lngMin: 126.7, lngMax: 127.25 }

// parseFloat는 ""에 NaN을, "126.9abc"에 126.9를 준다.
// Number.isFinite로 거르면 빈 문자열·널·쓰레기 값이 한 번에 걸린다.
const lng = parseFloat(props.mapx)
const lat = parseFloat(props.mapy)

const hasCoords =
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat > SEOUL_BOUNDS.latMin &&
  lat < SEOUL_BOUNDS.latMax &&
  lng > SEOUL_BOUNDS.lngMin &&
  lng < SEOUL_BOUNDS.lngMax

// 🔴 Leaflet 기본 마커 아이콘은 Vite 번들에서 깨진다.
// 아이콘 PNG 경로를 CSS 상대경로로 참조하는데, 번들 후 그 경로가 사라져 마커가 안 보인다.
// 이미지가 아예 필요 없는 divIcon(순수 HTML/CSS)을 쓰면 그 문제 자체가 없어진다.
// 모양은 시안의 물방울 마커 그대로다.
const markerIcon = L.divIcon({
  className: 'place-marker',
  html: '<span class="place-marker-pin"></span>',
  iconSize: [18, 18],
  // 물방울의 뾰족한 끝이 좌표를 가리켜야 한다. 중심이 아니라 아래 꼭짓점이 기준점이다.
  iconAnchor: [9, 18],
})

onMounted(() => {
  if (!hasCoords || !container.value) return

  map = L.map(container.value, {
    center: [lat, lng], // 🔴 [위도, 경도] = [mapy, mapx]
    zoom: 16,
    // 모달 안의 작은 지도다. 휠을 잡아채면 모달을 스크롤하려던 사용자가 갇힌다.
    scrollWheelZoom: false,
    // 좁아서 실수로 두 번 눌리기 쉽다. 확대는 컨트롤 버튼으로만.
    doubleClickZoom: false,
  })

  // 🔴 attribution은 OSM 타일 이용 약관상 필수다. 지우지 말 것.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map)

  L.marker([lat, lng], { icon: markerIcon, title: props.title, alt: props.title }).addTo(map)
})

// 🔴 이 정리가 없으면 모달을 닫았다 다시 열 때
// "Map container is already initialized" 에러가 나면서 지도가 안 뜬다.
// Leaflet이 컨테이너 DOM에 자기 인스턴스를 표시해 두기 때문에,
// Vue가 엘리먼트를 지우기 전에 Leaflet에게도 알려줘야 한다.
onBeforeUnmount(() => {
  map?.remove()
  map = null
})
</script>

<template>
  <!-- 좌표가 없거나 서울 밖(원본 오류)인 레코드가 있다. 빈 회색 칸을 남기면
       "지도가 깨졌다"로 읽히므로, 쓸 수 있는 위치가 없다는 사실을 글로 알린다.
       문구가 두 경우를 모두 덮어야 하므로 "없어서"가 아니라 "표시할 수 있는 게 없다"로 쓴다. -->
  <p v-if="!hasCoords" class="no-map">표시할 수 있는 위치 정보가 없습니다.</p>

  <!-- 🔴 role="img"를 쓰면 안 된다. Leaflet이 이 안에 줌 버튼을 넣는데,
       img로 선언하면 그 버튼들이 스크린리더에게 통째로 안 보이게 된다.
       지도는 그림이 아니라 조작할 수 있는 영역이므로 region이 맞다. -->
  <div v-else ref="container" class="map" role="region" :aria-label="`${title} 위치 지도`" />
</template>

<style scoped>
.map {
  height: 160px;
  border-radius: var(--radius-card);
  /* 타일이 라운드 모서리 밖으로 삐져나가지 않게 */
  overflow: hidden;
  background: var(--color-fill);
}

.no-map {
  margin: 0;
  padding: var(--space-4) var(--space-3);
  border-radius: var(--radius-card);
  background: var(--color-fill);
  color: var(--color-text-muted);
  font-size: 15px;
  font-weight: 500;
  text-align: center;
}

/* 🔴 divIcon의 내용물은 Leaflet이 컴포넌트 밖에서 만들어 붙이므로
   scoped 속성이 찍히지 않는다. :deep()으로 내려보내야 스타일이 닿는다. */
:deep(.place-marker-pin) {
  display: block;
  width: 18px;
  height: 18px;
  background: var(--color-primary);
  /* 시안의 물방울 모양 — 한 모서리만 각지게 두고 45도 돌린다 */
  border-radius: 50% 50% 50% 0;
  rotate: -45deg;
  border: 3px solid #fff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
}

/* Leaflet 기본 UI를 시안 톤으로 맞춘다 */
:deep(.leaflet-control-attribution) {
  font-size: 11px;
}

:deep(.leaflet-container) {
  font: inherit;
  /* Leaflet 기본 배경은 회색이다. 타일 로딩 중에도 카드 톤을 유지한다. */
  background: var(--color-fill);
}
</style>
