// 백엔드 에러 → 화면에 띄울 한국어 한 문장
//
// 이 파일이 백엔드 응답 규약(FastAPI의 detail)을 아는 유일한 곳이라서 src/api/ 아래에 둔다.
// 컴포넌트는 이 규약을 몰라야 한다.
//
// 🔴 src/api/mock/errors.js의 PASSWORD_MISMATCH_DETAIL / NOT_FOUND_DETAIL을
// 여기서 import하지 말 것. 그건 목업 전용이고, import하면 목업을 꺼도
// 목업 모듈이 배포물에 딸려 들어간다. (locations.js의 경고와 같은 이유)

const NETWORK_MESSAGE = '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.'
const GENERIC_MESSAGE = '오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'

/**
 * catch로 잡은 에러를 화면에 띄울 한국어 한 문장으로 바꾼다.
 * @param {unknown} err AxiosError 또는 그 밖의 에러
 * @returns {string} 한국어 문장
 */
export function toErrorMessage(err) {
  const detail = err?.response?.data?.detail

  // 🔴 typeof 검사가 필수다.
  // FastAPI의 422(검증 실패)는 detail이 문자열이 아니라 배열로 온다.
  // 검사를 빼면 화면에 [object Object]가 찍힌다.
  if (typeof detail === 'string' && detail.trim() !== '') return detail

  // response가 아예 없으면 네트워크 실패 · 타임아웃(client.js의 10초) · CORS다.
  // 백엔드 미배포인 지금 가장 흔한 경로다.
  if (!err?.response) return NETWORK_MESSAGE

  return GENERIC_MESSAGE
}
