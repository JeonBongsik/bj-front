<script setup>
// 앱 셸 — 헤더 + 라우터 뷰
import AppHeader from './components/AppHeader.vue'
</script>

<template>
  <AppHeader />

  <main>
    <RouterView />
  </main>

  <!-- 챗봇 위젯(ChatWidget) 자리 — 전역 플로팅으로 이후 단계에서 추가한다. -->
</template>

<style scoped>
main {
  min-height: calc(100svh - var(--header-height));
}
</style>
