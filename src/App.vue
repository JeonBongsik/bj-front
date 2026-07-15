<script setup>
// 앱 셸 — 헤더 + 라우터 뷰 + 전역 챗봇
import AppHeader from './components/AppHeader.vue'
import ChatWidget from './components/ChatWidget.vue'
</script>

<template>
  <div class="shell">
    <AppHeader />

    <main class="main">
      <RouterView />
    </main>

    <!-- 전역 플로팅. 라우트가 없으므로 화면을 옮겨 다녀도 대화가 유지된다. -->
    <ChatWidget />
  </div>
</template>

<style scoped>
/* 화면이 짧아도 배경이 뷰포트를 채우게 한다.
   🔴 예전엔 main에 calc(100svh - var(--header-height))를 썼는데, 그러면 헤더 높이를
   두 곳(토큰/실제 마크업)에서 관리하게 되고 한쪽만 바뀌면 조용히 어긋난다.
   지금 GNB는 높이를 고정하지 않으므로(패딩이 정한다) 그 계산 자체가 성립하지 않는다.
   flex로 남는 높이를 main에 주면 헤더가 몇 px이든 항상 맞는다. */
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100svh;
}

.main {
  flex: 1;
}
</style>
