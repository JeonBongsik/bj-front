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
  // 403(비밀번호 불일치)·404가 이 경로로 온다.
  if (typeof detail === 'string' && detail.trim() !== '') return detail

  // 422는 detail이 배열이다: [{ type, loc, msg, input }, ...]
  // 첫 항목의 msg만 쓴다. 여러 필드가 한꺼번에 틀리는 경우는 폼이 막고 있어서
  // 실제로는 거의 없고, 있더라도 한 줄짜리 자리에 여러 문장을 밀어넣을 수 없다.
  if (Array.isArray(detail) && detail.length > 0) {
    const msg = detail[0]?.msg
    if (typeof msg === 'string' && msg.trim() !== '') {
      // pydantic이 ValueError 메시지 앞에 "Value error, "를 붙인다. 사용자에게 보일 말이 아니다.
      // 벗겨내면 백엔드가 쓴 한국어 문구가 그대로 나온다
      // (예: "유효하지 않은 서울시 자치구 구역입니다. 올바른 예시: 종로구...").
      return msg.replace(/^Value error, /, '')
    }
  }

  // response가 아예 없으면 네트워크 실패 · 타임아웃(client.js의 10초) · CORS다.
  // Render 무료 플랜은 유휴 시 잠들어 첫 요청이 10초를 넘길 수 있는데, 그것도 여기로 온다.
  if (!err?.response) return NETWORK_MESSAGE

  return GENERIC_MESSAGE
}

/**
 * 없는 리소스(404)인지 판별한다.
 *
 * 이 함수가 여기 있는 이유: 백엔드 응답 규약(상태 코드)을 아는 곳을 이 파일 하나로 묶기 위함이다.
 * 화면이 err.response.status === 404를 직접 쓰기 시작하면 규약이 컴포넌트로 새고,
 * 이 파일 맨 위 주석("컴포넌트는 이 규약을 몰라야 한다")이 거짓이 된다.
 *
 * 쓰임새: 404는 다시 시도해도 소용없으므로 AsyncState의 retryable을 false로 넘긴다.
 * @param {unknown} err AxiosError 또는 그 밖의 에러
 * @returns {boolean}
 */
export function isNotFound(err) {
  return err?.response?.status === 404
}
