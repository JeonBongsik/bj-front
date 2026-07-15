import axios from 'axios'

// 요청 타임아웃 (ms)
const TIMEOUT_MS = 10000
// 개발 환경 전용 폴백 주소
const DEV_FALLBACK_BASE_URL = 'http://localhost:8000'

/**
 * baseURL을 결정한다.
 * 프로덕션에서 환경변수가 비어 있으면 localhost로 폴백하지 않는다.
 * (배포된 사이트가 조용히 사용자의 localhost를 호출하는 것을 막기 위함)
 */
function resolveBaseURL() {
  const configured = import.meta.env.VITE_API_BASE_URL

  if (!configured) {
    if (import.meta.env.DEV) {
      console.warn(
        `[api] VITE_API_BASE_URL이 설정되지 않아 ${DEV_FALLBACK_BASE_URL}로 폴백합니다. .env 파일을 확인하세요.`,
      )
      return DEV_FALLBACK_BASE_URL
    }
    console.error('[api] VITE_API_BASE_URL이 설정되지 않았습니다. API 호출이 실패합니다.')
    return ''
  }

  // 엔드포인트가 '/api/...'로 시작하므로 끝 슬래시를 제거해 '//api/...'를 방지한다.
  return configured.replace(/\/+$/, '')
}

// 프로젝트 전역에서 사용하는 유일한 axios 인스턴스
const client = axios.create({
  baseURL: resolveBaseURL(),
  timeout: TIMEOUT_MS,
})

export default client
