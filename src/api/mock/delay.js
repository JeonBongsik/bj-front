// 목업 응답 지연
// 즉시 반환하면 로딩 상태가 한 프레임도 보이지 않아 스피너·스켈레톤을 검증할 수 없다.
// 실제 네트워크와 비슷한 지연을 넣어 로딩 UI가 실제로 뜨는지 눈으로 확인하게 한다.
export const MOCK_DELAY_MS = 400

/**
 * 지정한 시간만큼 기다린다.
 * @param {number} ms 대기 시간 (기본 MOCK_DELAY_MS)
 * @returns {Promise<void>}
 */
export function sleep(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
