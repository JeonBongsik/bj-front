import client from './client'

// 목업 스위치. 백엔드 연동 시 .env에서 VITE_USE_MOCK=false로 바꾼다.
// 환경변수는 항상 문자열이므로 'true'와 비교한다. ('false'도 truthy한 문자열이다)
//
// 🔴 이 줄을 공용 모듈로 빼지 말 것.
// 빌드 시 Vite가 import.meta.env.VITE_USE_MOCK을 리터럴로 치환하는데,
// 같은 파일 안에 있어야 `if (false)` 분기가 청크 분할 전에 제거된다.
// 다른 파일에서 import해 오면 목업을 꺼도 목업 데이터 청크(약 210KB)가 배포물에 그대로 남는다.
// (실측: 공용 모듈 방식은 켜든 끄든 dist 270KB, 이 방식은 끄면 5KB)
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * 카테고리별 장소 목록을 조회한다. (카테고리당 최대 100건 — 백엔드 제약)
 * category는 한글 카테고리명("관광지" 등)이며, params 직렬화 시 axios가 인코딩하므로
 * 여기서 별도로 encodeURIComponent를 호출하지 않는다.
 * @param {string} category 한글 카테고리명
 * @returns {Promise<Array>} 장소 배열
 */
export async function fetchLocations(category) {
  if (USE_MOCK) {
    // 동적 import라서 목업을 끄면 목업 데이터가 배포물에서 통째로 빠진다.
    const { mockFetchLocations } = await import('./mock/locations.mock')
    return mockFetchLocations(category)
  }

  const response = await client.get('/api/locations', { params: { category } })
  return response.data
}
