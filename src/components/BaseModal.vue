<script setup>
// 모달 껍데기 — 행동만 담고 내용은 슬롯으로 받는다
//
// 여기 있는 것: 오버레이, 배경 클릭 닫기, ESC 닫기, 배경 스크롤 잠금,
//              포커스 이동/복원, body로 Teleport.
// 여기 없는 것: 무엇을 보여줄지. 그건 쓰는 쪽이 정한다.
//
// 8단계의 PasswordModal이 이 껍데기를 그대로 재사용한다.
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { lockBodyScroll, unlockBodyScroll } from '../composables/useScrollLock'

const props = defineProps({
  open: { type: Boolean, default: false },
  // 스크린리더가 읽을 모달 이름
  label: { type: String, default: '' },
  // 열릴 때 포커스를 줄 요소의 CSS 선택자(모달 내부 기준).
  // 비우면 패널 자신에 포커스한다.
  //
  // 🔴 이게 필요한 이유: 소비자가 slot 안에서 직접 focus()를 부르면
  // 아래 nextTick 포커스와 순서 경합이 나서 패널이 포커스를 도로 뺏어간다.
  // 어디에 포커스할지는 모달을 여는 쪽이 알지만, 언제 포커스할지는 여기만 안다.
  initialFocus: { type: String, default: '' },
  // 패널 최대 폭(px). 시안의 장소 상세 팝업은 440px, 비밀번호 모달은 그보다 좁다.
  // 소비자가 scoped CSS로 .panel을 덮으려면 :deep()을 써야 하는데, 그건 껍데기의
  // 내부 클래스명에 의존하게 되어 계약이 새어 나간다. 폭은 prop으로 받는다.
  maxWidth: { type: Number, default: 440 },
})

const emit = defineEmits(['close'])

const panel = ref(null)
// 모달을 열기 직전에 포커스가 있던 요소. 닫을 때 여기로 돌려준다.
let previouslyFocused = null

function onKeydown(event) {
  if (event.key === 'Escape') emit('close')
}

// 🔴 동시에 여러 BaseModal 인스턴스가 존재할 수 있다(예: 다른 모달이 열려 있는 동안
// 이 컴포넌트가 닫힌 채로 마운트되거나 언마운트되는 경우). 이때 "지금 열려 있는
// 모달이 몇 개인가"를 컴포넌트 인스턴스가 아니라 전역에서 세어야 스크롤 잠금을
// 정확히 걸고 풀 수 있다.
//
// 이 카운터는 useScrollLock.js(별도 모듈)에 둔다. <script setup> 블록은 컴파일되면
// 전부 setup() 함수 본문 안으로 들어가므로, 여기 이 파일 안에서 "let openModalCount = 0"
// 처럼 선언하면 모듈 스코프가 아니라 인스턴스마다 따로 생기는 지역 변수가 되어버린다
// (실제로 이전 코드가 이 실수를 저질러, 모달 2개를 열고 하나만 닫으면 나머지 모달이
// 열려 있는데도 스크롤 잠금이 풀리는 버그가 있었다). 진짜 모듈 스코프가 필요하므로
// 컴포넌트가 아닌 일반 .js 파일로 분리하고 import해서 쓴다.

// 이 인스턴스가 지금 "활성"(keydown 리스너 등록 + 스크롤 잠금 카운터 기여) 상태인지.
// deactivate()가 두 번 호출되어도(예: watch로 닫힌 뒤 onUnmounted가 또 부르는 경우)
// 카운터가 중복으로 깎이지 않도록 이 플래그로 막는다.
let isActive = false

function activate() {
  if (isActive) return
  isActive = true
  previouslyFocused = document.activeElement
  document.addEventListener('keydown', onKeydown)
  // 모달 뒤의 페이지가 같이 스크롤되면 안 된다.
  lockBodyScroll()

  // 🔴 포커스 이동은 activate() 안에서 한다 — watch(open)과 onMounted(열린 채 마운트)
  // 두 경로가 모두 activate()를 거치므로, 여기 한 곳에만 두면 두 경로가 항상 같은
  // 포커스 로직을 탄다. 이전엔 이 로직이 watch의 open 분기에만 있어서, "열린 채
  // 마운트"되는 경로(예: PasswordModal을 v-if로 감싸는 경우)는 initialFocus를
  // 무시하고 항상 패널에 포커스하는 버그가 있었다.
  nextTick(() => {
    // DOM에 그려진 뒤에야 포커스를 줄 수 있다.
    // 선택자가 있으면 그 요소에, 없거나 못 찾으면 패널에 포커스한다.
    const target = props.initialFocus ? panel.value?.querySelector(props.initialFocus) : null
    ;(target ?? panel.value)?.focus()
  })
}

function deactivate() {
  if (!isActive) return
  isActive = false
  document.removeEventListener('keydown', onKeydown)
  unlockBodyScroll()
}

// 🔴 Teleport로 body에 붙이는 이유:
// 모달이 .card나 .container 안에 남아 있으면 부모의 overflow: hidden이나
// transform이 position: fixed를 가둬 버려 화면 한가운데에 뜨지 못한다.
watch(
  () => props.open,
  (open) => {
    if (open) {
      activate()
    } else {
      deactivate()
      // 모달을 연 그 버튼으로 포커스를 돌려준다. 키보드 사용자가 길을 잃지 않는다.
      previouslyFocused?.focus?.()
      previouslyFocused = null
    }
  },
)

// 🔴 여기에 immediate: true를 쓰지 않는 이유:
// immediate를 주면 open이 처음부터 false여도 콜백이 한 번 실행되는데, 그러면
// else 분기가 돌면서 deactivate() → unlockBodyScroll()이 호출되어 다른 모달이
// 이미 걸어둔 스크롤 잠금까지 풀려버릴 수 있다.
// 그래서 "열려 있는 상태로 마운트된 경우"만 아래 onMounted에서 직접 activate()를
// 부르고, 닫힌 채 마운트되는 경우는 아무 것도 하지 않는다.
onMounted(() => {
  // 마운트 시점부터 이미 열려 있었다면(v-if로 붙는 경우 등) activate()가 포커스까지
  // 처리하므로 여기서 따로 focus()를 부르지 않는다 — watch(open) 경로와 동일하게
  // initialFocus를 존중한다.
  if (props.open) activate()
})

// 🔴 열린 채로 화면이 바뀌면(예: 모달을 열어둔 채 뒤로가기) watch의 else가 실행되지
// 않는다. 정리하지 않으면 keydown 리스너가 남고 body 스크롤이 영영 잠길 수 있다.
// deactivate()는 isActive 플래그로 중복 호출을 막으므로, 이미 닫혀 있던 경우
// 카운터를 또 깎지 않는다.
onUnmounted(() => {
  deactivate()
})
</script>

<template>
  <Teleport to="body">
    <!-- @click.self — 오버레이 자신을 눌렀을 때만 닫는다.
         .self가 없으면 모달 내용을 클릭해도 이벤트가 올라와 닫힌다. -->
    <div v-if="open" class="overlay" @click.self="emit('close')">
      <div
        ref="panel"
        class="panel"
        :style="{ maxWidth: `${maxWidth}px` }"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        tabindex="-1"
      >
        <!-- 🔴 ×(텍스트 글리프)가 아니라 벡터 아이콘이다. 글리프는 폰트마다 크기·굵기·
             세로 위치가 제각각이라 원 안에서 미묘하게 어긋난다(핸드오프 README도
             아이콘은 lucide로 교체를 전제한다). ChatWidget의 닫기와 같은 아이콘이다. -->
        <button type="button" class="close" aria-label="닫기" @click="emit('close')">
          <X :size="18" :stroke-width="2.5" aria-hidden="true" />
        </button>
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3);
  /* 시안의 딤은 검정이 아니라 잉크색 계열이다. 뒤 화면이 탁해지지 않고 가라앉는다. */
  background: var(--dim);
}

.panel {
  position: relative;
  width: 100%;
  /* max-width는 maxWidth prop이 인라인 스타일로 준다. */
  /* 내용이 길어도 화면을 넘지 않게. 넘치면 모달 안에서 스크롤한다. */
  max-height: calc(100vh - var(--space-5));
  overflow-y: auto;
  border-radius: var(--radius-modal);
  background: var(--color-surface);
  box-shadow: var(--shadow-modal);
}

/* 포커스가 패널 자체에 올 때 파란 테두리가 뜨는 건 시끄럽다.
   포커스 위치는 모달이 열린 것 자체로 드러난다. */
.panel:focus {
  outline: none;
}

/* 🔴 닫기 버튼은 자기 배경을 반드시 갖는다.
   예전엔 background: transparent에 회색(#8b95a1) 글리프여서, 대비가 "그 순간 뒤에
   무슨 이미지가 깔렸는가"에 좌우됐다. 장소 상세 팝업은 썸네일이 패널 맨 위까지
   올라오므로 버튼이 사진 위에 그대로 얹힌다 — 실측 대비가 흰 배경에서 3.04:1,
   밝은 사진 위에서 2.18:1, 하늘색 사진 위에서 1.55:1로 무너졌다(아이콘 기준 3:1).
   흰 원을 깔면 뒤에 무엇이 오든 잉크 대비가 16.6:1로 고정된다. */
.close {
  position: absolute;
  top: var(--space-3);
  right: var(--space-3);
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
  /* 흰 패널 위(비밀번호 모달)에서는 원이 배경에 묻히므로 옅은 테두리로 형태를 남기고,
     사진 위(장소 상세)에서는 그림자가 버튼을 띄운다. 두 경우 다 한 벌로 해결된다. */
  box-shadow:
    inset 0 0 0 1px var(--color-border),
    0 2px 8px rgba(25, 31, 40, 0.16);
  transition:
    background var(--transition),
    color var(--transition);
}

.close:hover {
  background: var(--color-fill);
  color: var(--color-ink);
}

.close:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
