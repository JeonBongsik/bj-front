# Phase 0 계약서 — 트랙 시작 전 반드시 읽을 것

Phase 0이 확정한 **이름과 shape**다. 4개 트랙이 전부 여기에 기댄다.

> 🔴 이 문서에 나오는 파일은 **읽기 전용**이다. 트랙에서 고치면 다른 3트랙이 조용히 깨진다.
> 부족한 게 있으면 직접 고치지 말고 **보고**할 것.

---

## 1. 디자인 토큰 (`src/style.css`)

기존 변수명은 전부 유지했고 값만 시안(토스풍)으로 갈아끼웠다. 새로 생긴 것은 ★.

### 색

| 변수 | 값 | 용도 |
|---|---|---|
| `--color-primary` | `#3182f6` | 파란 포인트 1색 |
| ★ `--color-primary-hover` | `#1b64da` | 버튼 hover |
| ★ `--color-primary-strong` | `#1f6fe5` | 카토그램 최진하게 |
| `--color-primary-weak` | `#eaf2ff` | 칩/뱃지 배경 |
| ★ `--color-ink` | `#191f28` | **제목** |
| `--color-text` | `#333d4b` | 본문 |
| `--color-text-weak` | `#4e5968` | 보조 |
| ★ `--color-text-weaker` | `#6b7684` | 보조 |
| ★ `--color-text-muted` | `#8b95a1` | 메타 |
| ★ `--color-text-faint` | `#adb5bd` | 흐린 메타/비활성 |
| `--color-bg` | `#f2f4f6` | 페이지 배경 |
| `--color-surface` | `#ffffff` | 카드/모달 |
| ★ `--color-fill` | `#f7f8fa` | 카드 필 |
| `--color-border` | `#eef0f3` | 보더 |
| ★ `--color-input-bg` | `#f2f4f6` | 회색 필 입력창 |
| `--color-danger` | `#e5484d` | 삭제 |
| ★ `--color-danger-weak` | `#feecec` | 삭제 버튼 배경 |
| ★ `--color-hot` | `#ff6b4a` | 카토그램 HOT 뱃지 |

뱃지 팔레트(4색): `--badge-{blue,orange,green,gray}` + `--badge-{...}-bg`
→ 직접 쓰지 말고 **`BaseBadge`의 `tone` prop**을 쓸 것.

### 모양·기타

- 라운드: `--radius-chip:8` `--radius-btn:12` `--radius-input:14` `--radius-card:16` `--radius-pill:20` `--radius-modal:22` (기존 `--radius-sm:4` `--radius-md:8`도 남아 있음)
- 그림자: `--shadow-card` `--shadow-card-hover` `--shadow-modal` `--shadow-fab` / 딤 `--dim`
- 간격: `--space-1..5` (4/8/16/24/40) — 변경 없음
- `--font-sans` = Pretendard + 기존 폴백 (CDN은 `index.html`)
- `--container-width: 1180px` (1120 → 1180), `--transition: .16s ease`

### 유틸 클래스

- `.container` — 중앙 정렬. 좌우 패딩 40px(모바일 16px)
- `.tight` — `letter-spacing: -0.03em`. **제목에만** 쓴다(본문은 기본 자간)
- `prefers-reduced-motion` 전역 처리는 `style.css`가 이미 한다 → 트랙에서 또 쓰지 말 것

---

## 2. `normalizePost()` 출력 shape (`src/api/normalize.js`)

`api/posts.js`의 `fetchPosts`/`fetchPost`가 **목업·실서버 무관하게 항상** 통과시킨다.
화면은 언제나 아래 모양의 완전한 객체만 본다.

```js
{
  id,                     // number | string
  title,                  // string
  content,                // string
  createdAt,              // string "2026-07-14T15:30:00"  🔴 camelCase (created_at 아님)
  district,               // string  — 항상 채워짐. 25개 자치구 중 하나 (null 아님)
  topic,                  // string  — 항상 채워짐. '일상'|'질문'|'맛집'|'꿀팁'
  viewCount,              // number  30~2400
  commentCount,           // number  0~24
  thumbnail,              // string | null   🔴 유일하게 null이 올 수 있는 필드
}
```

- `district`/`topic`/`viewCount`/`commentCount`는 **id 해시 기반 결정적** 파생값이다.
  새로고침해도 안 변한다. (검증 완료)
- `thumbnail`은 지어내지 않는다 → **`null`이면 텍스트 카드로 폴백**하는 경로를 반드시 만들 것.
  현재 목업 99건 중 32건만 썸네일이 있다.
- 썸네일 URL은 TourAPI 실제 주소라 **죽어 있을 수 있다** → `@error` 폴백 필수.
- 목록 순서는 **최신순으로 이미 정렬**되어 있다. 다시 정렬하지 말 것.

### 작성/수정 시 `topic`

`createPost/updatePost({ title, content, password, topic })` — `topic`은 넘겨도 되지만
**실서버 body에는 안 들어간다**(백엔드에 컬럼 없음 → 400 위험). 목업 모드에서만 보관된다.

---

## 3. 상수

### `src/constants/districts.js`
```js
DISTRICTS          // string[] — 서울 25개 자치구
isDistrict(v)      // boolean  — ?district= 쿼리 검증용 (사용자가 손으로 고칠 수 있다)
parseDistrict(a1)  // string|null — 장소 addr1에서 자치구 추출. 못 찾으면 null
```

### `src/constants/topics.js`
```js
TOPICS             // [{ value, label, badge }] — 일상/질문/맛집/꿀팁
ALL_TOPICS         // 'all' — 세그먼트의 '전체'
getTopic(v)        // 정의 객체 | undefined
getTopicBadgeTone(v)  // 'green'|'gray'|'orange' — BaseBadge의 tone에 그대로 넘긴다
```

> 🔴 `categories.js`(공공데이터 contentType)와 **절대 섞지 말 것**. 시안 IA의 핵심이 두 축 분리다.
> '맛집'이 양쪽에 다 있지만 맥락(장소 vs 글)이 다른 별개 값이다.

---

## 4. 공용 컴포넌트 props / slots / emits

| 컴포넌트 | props | slots | emits |
|---|---|---|---|
| `BaseBadge` | `tone` `'blue'\|'orange'\|'green'\|'gray'` (기본 gray), `subtle` Boolean | default = **라벨(필수)** | — |
| `BaseButton` | `variant` `'filled'\|'ghost'\|'danger'` (기본 filled), `size` `'sm'\|'md'\|'lg'` (기본 md, 36/44/54px), `to` (있으면 RouterLink), `disabled`, `block`, `type` (기본 `'button'`) | default | — (네이티브 `@click`) |
| `BaseModal` | `open`, `label`, `initialFocus` (선택자), ★`maxWidth` Number (기본 440) | default | `close` |
| `AsyncState` | `loading`, `error` (AxiosError 객체), `empty`, `emptyText`, `retryable` | default, `empty` | `retry` |
| `Pagination` | `currentPage`, `totalPages` | — | `change(page)` |
| `PlaceImage` | `src`, `alt`, `category`, ★`height` Number\|null (null이면 4:3) | — | — |
| `PlaceCard` | `place`, ★`imageHeight` Number (기본 158) | — | `select(place)` |

주의사항:
- **`BaseBadge`는 라벨 없이 쓰지 말 것.** 색만으로 의미를 전하면 색맹 사용자에게 전부 회색이다.
- **`BaseButton`에 `to`를 주면 RouterLink**로 렌더된다. "글쓰기"처럼 생김새는 버튼인데 실제로는
  이동인 것들에 쓴다. router-link에 버튼 스타일을 따로 복사하지 말 것.
- **`BaseModal`의 폭은 `maxWidth` prop으로** 준다. `:deep(.panel)`로 덮지 말 것(내부 클래스명 의존).
  ✕ 닫기 버튼은 껍데기가 이미 그린다 — 슬롯 안에서 또 만들지 말 것.
- **`PlaceCard`는 tel을 안 그린다.** 시안 기준 카드는 title + addr1 한 줄이 전부고,
  tel은 어차피 축제공연행사 빼면 전 레코드가 빈 문자열이다. 전화는 상세 팝업에서만.
- **`AsyncState`의 분기 순서**(loading→error→empty)는 이미 맞춰져 있다. 뷰에서 v-if 사다리를 또 짜지 말 것.

---

## 5. 트랙 간 계약 (교차점 2개)

| 계약 | 생산 | 소비 |
|---|---|---|
| `/posts?district=강남구` | Track D (카토그램 타일 클릭) | Track A (PostListView 필터, `isDistrict()`로 검증) |
| GNB "글쓰기" → `/posts/new` | Track C (AppHeader) | Track A (PostCreateView) |

---

## 6. 설치된 의존성

`@lucide/vue` (아이콘), `leaflet` (지도) — **Phase 0에서만 설치**. 트랙에서 추가 금지.

> 계획서에 적힌 `lucide-vue-next`는 deprecated(“Please use @lucide/vue instead”)라
> 후속 패키지인 `@lucide/vue`로 설치했다. import 경로가 다르다:
> ```js
> import { Lock, Search, MapPin } from '@lucide/vue'
> ```

---

## 7. 변경 없는 절대 규칙

- 비밀번호 **평문** 유지. 해싱 금지. (시안 README의 "bcrypt 권장"은 **무시**)
- 인증 체계 없음. 공공 API 직접 호출 금지.
- 15번 카테고리: 화면엔 `label`(축제·행사), API엔 `category`(축제공연행사).
  `축제·행사`로 요청하면 **에러 없이 조용히 0건**이 온다.
- `mapx`=경도, `mapy`=위도, 문자열 → Leaflet은 `[parseFloat(mapy), parseFloat(mapx)]`.
