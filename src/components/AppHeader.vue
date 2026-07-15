<script setup>
// 전역 헤더
// 로고(홈)와 게시판 링크만 둔다. 카테고리 진입은 홈의 바로가기가 담당한다.
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink to="/" class="logo">LocalHub</RouterLink>
      <nav>
        <RouterLink to="/posts" class="nav-link">게시판</RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  height: var(--header-height);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-inner {
  height: 100%;
  max-width: var(--container-width);
  margin: 0 auto;
  padding: 0 var(--space-3);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.logo {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-primary);
  text-decoration: none;
}

.nav-link {
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-weak);
  text-decoration: none;
}

.nav-link:hover {
  color: var(--color-text);
}

/* 현재 게시판 화면일 때 강조 (vue-router가 붙여주는 클래스) */
.nav-link.router-link-active {
  color: var(--color-primary);
  background: var(--color-primary-weak);
}
</style>
