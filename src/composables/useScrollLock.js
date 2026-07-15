// body 스크롤 잠금 카운터
//
// 🔴 왜 별도 파일이어야 하는가:
// <script setup> 블록은 컴파일 시 전부 setup() 함수 본문 안으로 들어간다
// (@vue/compiler-sfc로 컴파일하면 `setup(__props, ...) { ... }` 안에 변수 선언이
// 그대로 옮겨진다). 즉 <script setup> 안에서 "let openModalCount = 0"처럼
// 선언한 변수는 모듈 스코프가 아니라 컴포넌트 인스턴스마다 새로 생기는
// 지역 변수다. 여러 BaseModal 인스턴스가 동시에 열려도 서로 다른 카운터를
// 보게 되어, 하나만 닫아도 나머지가 열려 있는데 스크롤 잠금이 풀리는
// 버그가 생긴다.
//
// 이 파일은 컴포넌트가 아니라 일반 모듈이므로 최상단 변수는 진짜 모듈
// 스코프다. 이 파일을 import하는 모든 BaseModal 인스턴스가 동일한
// openModalCount를 공유한다.
let openModalCount = 0

/**
 * 열린 모달 개수를 하나 늘리고, 0 → 1로 바뀌는 순간에만 body 스크롤을 잠근다.
 * 이미 다른 모달이 잠가둔 상태(카운터 > 0)라면 다시 잠글 필요가 없다.
 */
export function lockBodyScroll() {
  if (openModalCount === 0) {
    document.body.style.overflow = 'hidden'
  }
  openModalCount++
}

/**
 * 열린 모달 개수를 하나 줄이고, 1 → 0으로 바뀌는 순간에만 body 스크롤을 풀어준다.
 * 아직 다른 모달이 열려 있다면(카운터 > 0) 그 모달의 잠금까지 풀리지 않도록 둔다.
 * 카운터가 중복 해제 등으로 음수가 되지 않도록 방어한다.
 */
export function unlockBodyScroll() {
  openModalCount = Math.max(0, openModalCount - 1)
  if (openModalCount === 0) {
    document.body.style.overflow = ''
  }
}
