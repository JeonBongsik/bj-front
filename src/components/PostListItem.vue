<script setup>
// 게시글 목록의 행 하나 — 썸네일 + 주제 뱃지 + 제목 + 메타
//
// 홈(방금 올라온 글)과 수다방(/posts)이 같은 행을 쓴다.
// 5단계에 "카드는 addr1+addr2를 보여주는데 검색은 addr1만 본다"는 버그가 있었다.
// 두 곳이 각자 구현해서 생긴 일이라, 같은 것은 한 곳에서 만든다.
//
// 🔴 루트가 <li>다. 반드시 <ul> 안에서 써야 한다.
import { computed, ref, watch } from 'vue'
import { formatRelativeTime } from '../utils/postTime'
import { getTopicBadgeTone } from '../constants/topics'
import BaseBadge from './BaseBadge.vue'

const props = defineProps({
  // api/normalize.js의 normalizePost()를 통과한 게시글.
  // id/title/content/createdAt/district/topic/viewCount/commentCount가 항상 채워져 있고
  // thumbnail만 null일 수 있다.
  post: { type: Object, required: true },
})

// 🔴 목업 썸네일은 TourAPI의 실제 URL이라 죽어 있을 수 있다(posts.mock.js의 경고).
// onError로 잡아 플레이스홀더로 떨어뜨린다. 깨진 이미지 아이콘이 뜨는 게 최악이다.
const imageFailed = ref(false)

// 🔴 페이지를 넘기면 Vue가 이 컴포넌트 인스턴스를 재사용한다(:key가 post.id라 대개
// 새로 만들지만, 우연히 같은 위치·같은 id가 오면 재사용된다). 썸네일 URL이 바뀌었는데
// 실패 플래그가 남아 있으면 멀쩡한 사진이 플레이스홀더로 가려진다.
watch(
  () => props.post.thumbnail,
  () => {
    imageFailed.value = false
  },
)

const hasThumbnail = computed(() => Boolean(props.post.thumbnail) && !imageFailed.value)

const time = computed(() => formatRelativeTime(props.post.createdAt))
const tone = computed(() => getTopicBadgeTone(props.post.topic))

// 조회수는 네 자리를 넘는 글이 있다. 1,204처럼 끊어야 읽힌다.
const viewCount = computed(() => props.post.viewCount.toLocaleString('ko-KR'))
</script>

<template>
  <li class="item">
    <RouterLink :to="`/posts/${post.id}`" class="link">
      <!-- alt=""로 두는 이유: 바로 옆에 제목이 있어 썸네일은 장식이다.
           스크린리더가 URL이나 제목을 두 번 읽게 하지 않는다. -->
      <img
        v-if="hasThumbnail"
        :src="post.thumbnail"
        alt=""
        class="thumb"
        loading="lazy"
        @error="imageFailed = true"
      />
      <div v-else class="thumb thumb-empty" aria-hidden="true" />

      <div class="body">
        <BaseBadge :tone="tone">{{ post.topic }}</BaseBadge>
        <h3 class="title">{{ post.title }}</h3>
        <p class="meta">
          익명 · 조회 {{ viewCount }} · 댓글 {{ post.commentCount }}<template v-if="time">
            · {{ time }}</template
          >
        </p>
      </div>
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
  display: flex;
  align-items: center;
  gap: var(--space-3);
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

.thumb {
  flex: none;
  width: 104px;
  height: 78px;
  border-radius: var(--radius-btn);
  object-fit: cover;
  background: var(--color-border);
}

/* 썸네일 없는 글이 절반쯤 된다(목업이 의도적으로 그렇게 섞여 있다).
   빈 회색 사각형은 로딩 중인 것처럼 보이므로, 사선 줄무늬로 "원래 없는 자리"임을 알린다. */
.thumb-empty {
  background: repeating-linear-gradient(
    135deg,
    #dfe5ee 0 11px,
    var(--color-border) 11px 22px
  );
}

.body {
  /* 🔴 min-width: 0이 없으면 flex 아이템이 내용만큼 벌어져 제목 말줄임이 안 걸린다.
     flex 기본값 min-width: auto가 축소를 막기 때문이다. */
  min-width: 0;
  flex: 1;
}

.title {
  margin: var(--space-2) 0 6px;
  color: var(--color-ink);
  font-size: 17px;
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
  font-size: 13px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .thumb {
    width: 84px;
    height: 63px;
  }

  .title {
    font-size: 16px;
    /* 모바일은 가로가 좁아 말줄임이 제목을 거의 다 먹는다. 두 줄까지 허용한다. */
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    white-space: normal;
  }
}
</style>
