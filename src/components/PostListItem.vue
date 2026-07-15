<script setup>
// 게시글 목록의 행 하나 — 제목 + 작성일
//
// 홈(최신 5건)과 게시판(/posts)이 같은 행을 쓴다.
// 5단계에 "카드는 addr1+addr2를 보여주는데 검색은 addr1만 본다"는 버그가 있었다.
// 두 곳이 각자 구현해서 생긴 일이라, 같은 것은 한 곳에서 만든다.
//
// 🔴 루트가 <li>다. 반드시 <ul> 안에서 써야 한다.
import { computed } from 'vue'
import { formatDate } from '../utils/formatDate'

const props = defineProps({
  // api/normalize.js의 normalizePost()를 통과한 게시글.
  // id/title/content/createdAt/district/topic/viewCount/commentCount/thumbnail이 항상 채워져 있다.
  post: { type: Object, required: true },
})

// 형식이 깨졌으면 formatDate가 ''를 주고 자리만 빈다.
const date = computed(() => formatDate(props.post.createdAt))
</script>

<template>
  <li class="item">
    <RouterLink :to="`/posts/${post.id}`" class="link">
      <span class="title">{{ post.title }}</span>
      <span class="date">{{ date }}</span>
    </RouterLink>
  </li>
</template>

<style scoped>
.item {
  border-top: 1px solid var(--color-border);
}

/* 첫 행 위에는 선이 없다. 목록 컨테이너의 테두리와 겹친다. */
.item:first-child {
  border-top: none;
}

.link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3);
  color: var(--color-text);
  text-decoration: none;
}

.link:hover {
  background: var(--color-bg);
}

/* 제목이 길면 줄바꿈 대신 말줄임. 날짜가 밀려나지 않게 한다. */
.title {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.date {
  flex-shrink: 0;
  color: var(--color-text-weak);
  font-size: 14px;
}
</style>
