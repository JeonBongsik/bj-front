<script setup>
// 검색어와 맞은 글자에 형광펜을 긋는다.
//
// 수다방(제목)과 장소 목록(제목·주소)이 같이 쓴다. 원래 이 마크업과 .hit 스타일은
// PostListItem 안에 있었는데, 장소 카드에도 필요해지면서 밖으로 꺼냈다.
// 두 곳에 복붙하면 형광펜 색이 화면마다 갈라진다.
//
// 🔴 여기가 HTML을 만들지 않는다는 게 핵심이다. splitByKeyword가 준 조각을
// {{ }}로 찍으면 Vue가 escape해 준다. v-html로 <mark>를 끼워 넣는 흔한 구현은
// 로그인 없는 이 게시판에서 그대로 XSS가 된다. 자세한 이유는 utils/highlight.js 참고.
import { computed } from 'vue'
import { splitByKeyword } from '../utils/highlight'

const props = defineProps({
  // 그릴 원문 (게시글 제목, 장소 이름, 주소 …)
  text: { type: String, default: '' },
  // 강조할 검색어. 비면 조각이 하나라 평범한 텍스트와 똑같이 그려진다 —
  // 검색이 없는 화면(홈)은 아무것도 넘기지 않으면 된다.
  keyword: { type: String, default: '' },
})

const segments = computed(() => splitByKeyword(props.text, props.keyword))
</script>

<template>
  <!-- 🔴 태그 사이에 줄바꿈을 넣지 말 것. 여기서 개행하면 조각 사이에 공백이
       생겨 "강남구" 가 "강남 구"로 벌어진다. >< 가 붙어 있는 건 그래서다. -->
  <template v-for="(seg, i) in segments" :key="i"
    ><mark v-if="seg.hit" class="hit">{{ seg.text }}</mark
    ><template v-else>{{ seg.text }}</template></template
  >
</template>

<style scoped>
/* 🔴 <mark>의 브라우저 기본값은 노란 배경에 검은 글씨다. 반드시 덮어써야 한다.
   🔴 파란 글씨로 만들지 않는다. 제목이 링크(수다방)나 버튼(장소 카드) 안이라
   몇 글자만 파랗게 칠하면 거기만 따로 누를 수 있는 것처럼 보인다.
   대신 잉크로 눌러 준다 — 색이 아니라 농도로 강조한다.

   🔴 inherit이면 안 되는 이유(실측):
   장소 카드의 주소 줄은 --color-text-muted(#8b95a1)다. 그 회색이 tint 배경
   위에 오면 대비가 2.07:1까지 떨어져 검색어가 카드에서 제일 안 읽히는 글자가 된다.
   맞은 글자가 더 흐려지는 건 형광펜이 하는 일의 정반대다.
   잉크로 고정하면 제목(이미 잉크)은 그대로고 주소는 11.3:1로 올라온다.

   가로 패딩만큼 음수 마진으로 되밀어, 하이라이트가 생겨도 글자 위치가 밀리지 않게 한다
   (검색어를 한 글자씩 칠 때마다 제목이 들썩이면 눈이 피로하다). */
.hit {
  margin: 0 -2px;
  padding: 0 2px;
  border-radius: 3px;
  background: var(--color-primary-tint);
  color: var(--color-ink);
}
</style>
