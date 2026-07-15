import { ref, shallowRef } from 'vue'

// 비동기 호출 한 번을 감싸는 컴포저블
//
// 모든 화면이 "loading 켜고 → 부르고 → 성공하면 담고 → 실패하면 error 담고 비우고 → loading 끄기"를
// 똑같이 반복한다. 그 패턴을 여기 한 곳에 둔다.
//
// 🔴 이 컴포저블의 진짜 존재 이유는 요청 경합(race) 가드다.
// /places/12 → /places/32로 연달아 이동하면 요청이 두 번 나가는데,
// 먼저 보낸 12번 요청이 나중에 도착하면 32번 화면에 12번 데이터가 박힌다.
// 목업은 지연이 400ms 고정이라 항상 보낸 순서대로 도착해 재현되지 않는다.
// 실제 백엔드를 붙이는 11단계에서야 드러나는 종류의 버그다.
// requestId로 "가장 마지막에 시작한 요청"만 결과를 반영하게 막는다.

/**
 * 비동기 호출의 상태와 경합 가드를 관리한다.
 * @param {(...args: any[]) => Promise<any>} fetcher 호출할 API 함수 (src/api/ 경유)
 * @param {any} initialData 초기값이자 실패 시 되돌릴 값 (목록이면 [])
 * @returns {{ data: import('vue').ShallowRef, loading: import('vue').Ref<boolean>, error: import('vue').Ref<unknown>, run: (...args: any[]) => Promise<void> }}
 */
export function useAsync(fetcher, initialData = null) {
  // shallowRef를 쓰는 이유: 장소 100건의 속성 하나하나를 반응형으로 만들 필요가 없다.
  // 목록은 통째로 교체될 뿐 내부를 고치지 않으므로 얕은 반응성으로 충분하고 더 싸다.
  const data = shallowRef(initialData)
  const loading = ref(false)
  const error = ref(null)

  // 가장 마지막에 시작한 요청의 번호. 낡은 응답을 버리는 기준이다.
  let latestRequestId = 0

  /**
   * fetcher를 호출한다. 인자는 fetcher에 그대로 전달된다.
   * 던지지 않는다 — 실패는 error에 담긴다.
   */
  async function run(...args) {
    const requestId = ++latestRequestId

    loading.value = true
    error.value = null

    try {
      const result = await fetcher(...args)
      // 내가 기다리는 사이 더 새로운 요청이 시작됐다면 이 응답은 낡았다. 조용히 버린다.
      if (requestId !== latestRequestId) return
      data.value = result
    } catch (err) {
      if (requestId !== latestRequestId) return
      // 🔴 에러 객체를 그대로 담는다. 문자열로 바꾸지 말 것 —
      // 한국어 변환은 AsyncState 안의 toErrorMessage가 한다.
      error.value = err
      // 실패했으면 이전 결과를 비운다. 남겨 두면 에러 화면 뒤에 옛 목록이 남는다.
      data.value = initialData
    } finally {
      // 낡은 요청이 loading을 꺼 버리면 최신 요청의 스피너가 조기 종료된다.
      if (requestId === latestRequestId) loading.value = false
    }
  }

  return { data, loading, error, run }
}
