<script setup>
// 앱 셸 — 헤더 + 라우터 뷰
import AppHeader from './components/AppHeader.vue'
import ChatWidget from './components/ChatWidget.vue'
</script>

<template>
  <AppHeader />

  <main>
    <RouterView />
  </main>

  <!-- 전역 플로팅. 라우트가 없으므로 화면을 옮겨 다녀도 대화가 유지된다. -->
  <ChatWidget />
</template>

<style scoped>
main {
  min-height: calc(100svh - var(--header-height));
}
</style>
