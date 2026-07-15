import axios from 'axios'

// 목업 에러 생성
//
// 🔴 이 파일이 목업의 핵심이다.
// 화면은 에러를 `err.response?.status === 403`처럼 axios 에러 모양으로 분기한다.
// 목업이 평범한 Error를 던지면 그 분기 코드가 목업에서 한 번도 실행되지 않고,
// 백엔드 연동 후에야 깨진 걸 알게 된다.
// 따라서 실제 axios가 던지는 것과 같은 AxiosError를 만든다.

/**
 * 백엔드 에러 응답과 동일한 모양의 AxiosError를 만든다.
 * FastAPI는 에러 본문을 { detail: "..." } 로 내려준다.
 * @param {number} status HTTP 상태 코드 (403 | 404)
 * @param {string} detail 백엔드가 내려주는 detail 메시지
 * @returns {import('axios').AxiosError}
 */
export function makeApiError(status, detail) {
  return new axios.AxiosError(
    `Request failed with status code ${status}`,
    // 4xx는 axios가 ERR_BAD_REQUEST로 분류한다.
    axios.AxiosError.ERR_BAD_REQUEST,
    undefined, // config — 목업은 실제 요청을 보내지 않으므로 없다
    undefined, // request
    { status, data: { detail } },
  )
}

// 백엔드가 실제로 내려주는 메시지. 화면에 그대로 노출되므로 문구를 맞춘다.
export const PASSWORD_MISMATCH_DETAIL = '비밀번호가 일치하지 않아 권한이 없습니다.'
export const NOT_FOUND_DETAIL = '게시글을 찾을 수 없습니다.'
