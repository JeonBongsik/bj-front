<script setup>
// 게시글 목록의 행 하나 — 지역 뱃지 + 제목 + 메타
//
// 홈(방금 올라온 글)과 수다방(/posts)이 같은 행을 쓴다.
// 5단계에 "카드는 addr1+addr2를 보여주는데 검색은 addr1만 본다"는 버그가 있었다.
// 두 곳이 각자 구현해서 생긴 일이라, 같은 것은 한 곳에서 만든다.
//
// 🔴 루트가 <li>다. 반드시 <ul> 안에서 써야 한다.
import { computed } from 'vue'
import { formatRelativeTime } from '../utils/postTime'
import { getDistrictTone } from '../constants/districts'
import BaseBadge from './BaseBadge.vue'
import HighlightText from './HighlightText.vue'

const props = defineProps({
  // api/normalize.js의 normalizePost()를 통과한 게시글.
  // id/title/content/createdAt/district/viewCount/commentCount가 항상 채워져 있다.
  post: { type: Object, required: true },

  // 제목에서 강조할 검색어. 수다방만 넘기고 홈은 넘기지 않는다(검색이 없으므로).
  // 빈 문자열이면 splitByKeyword가 조각 하나를 주므로 지금까지와 똑같이 그려진다.
  keyword: { type: String, default: '' },
})

const time = computed(() => formatRelativeTime(props.post.createdAt))
const tone = computed(() => getDistrictTone(props.post.district))

// 조회수는 네 자리를 넘는 글이 있다. 1,204처럼 끊어야 읽힌다.
const viewCount = computed(() => props.post.viewCount.toLocaleString('ko-KR'))
</script>

<template>
  <li class="item">
    <RouterLink :to="`/posts/${post.id}`" class="link">
      <BaseBadge :tone="tone">{{ post.district }}</BaseBadge>
      <!-- 검색어가 없으면(홈) 평범한 제목 한 줄과 똑같이 그려진다. -->
      <h3 class="title">
        <HighlightText :text="post.title" :keyword="keyword" />
      </h3>
      <p class="meta">
        익명 · 조회 {{ viewCount }} · 댓글 {{ post.commentCount }}<template v-if="time">
          · {{ time }}</template
        >
      </p>
    </RouterLink>
  </li>
</template>

<style scoped>
/* 🔴 흰 페이지 위의 회색 필 카드다. 이 카드가 보이려면 부모 화면의 배경이
   흰색(--color-surface)이어야 한다 — 페이지 기본 배경(--color-bg)은 이 필과
   거의 같은 회색이라 카드가 배경에 녹아 사라진다.
   PostListView가 .page로 흰 배경을 깔아 주는 것을 전제로 한다. */
.item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-fill);
  transition:
    background var(--transition),
    border-color var(--transition);
}

/* 시안에 행 hover는 없지만, 클릭 가능한 줄이라는 신호는 필요하다.
   카드를 띄우는 대신(리스트에선 10줄이 같이 들썩여 산만하다) 필만 살짝 밝힌다. */
.item:hover {
  border-color: #e2e6ec;
  background: var(--color-surface);
}

.link {
  display: block;
  padding: 14px 16px;
  color: inherit;
  text-decoration: none;
}

/* 포커스 링은 링크가 아니라 카드 전체에 둘러야 어디에 있는지 보인다. */
.link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
  border-radius: var(--radius-card);
}

.title {
  margin: var(--space-2) 0 6px;
  color: var(--color-ink);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.4;
  /* 제목이 길면 한 줄로 자른다. 카드 높이가 들쭉날쭉해지지 않게. */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.meta {
  margin: 0;
  color: var(--color-text-faint);
  font-size: 15px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .title {
    font-size: 18px;
    /* 모바일은 가로가 좁아 말줄임이 제목을 거의 다 먹는다. 두 줄까지 허용한다. */
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    white-space: normal;
  }
}
</style>
