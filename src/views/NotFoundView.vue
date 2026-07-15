<script setup>
// 404 화면
// 담당 범위: 정의되지 않은 경로로 들어온 사용자를 홈으로 안내
</script>

<template>
  <div class="container">
    <h1>페이지를 찾을 수 없습니다</h1>
    <p>주소가 잘못되었거나 삭제된 페이지입니다.</p>
    <RouterLink to="/">홈으로 돌아가기</RouterLink>
  </div>
</template>
