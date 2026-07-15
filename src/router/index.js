import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import PlaceListView from '../views/PlaceListView.vue'
import PostListView from '../views/PostListView.vue'
import PostCreateView from '../views/PostCreateView.vue'
import PostDetailView from '../views/PostDetailView.vue'
import PostEditView from '../views/PostEditView.vue'
import NotFoundView from '../views/NotFoundView.vue'

// 라우트 수가 적으므로 지연 로딩 없이 전부 정적 import 한다.
const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/places/:contentTypeId', name: 'place-list', component: PlaceListView },
  { path: '/posts', name: 'post-list', component: PostListView },
  // ⚠️ '/posts/new'는 '/posts/:id'보다 먼저 와야 한다. 순서를 바꾸면 'new'가 id로 잡힌다.
  { path: '/posts/new', name: 'post-create', component: PostCreateView },
  { path: '/posts/:id', name: 'post-detail', component: PostDetailView },
  { path: '/posts/:id/edit', name: 'post-edit', component: PostEditView },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  // 화면 이동 시 항상 최상단으로
  scrollBehavior: () => ({ top: 0 }),
})

export default router
