// 검색어 하이라이트 — 문자열을 "맞은 조각 / 안 맞은 조각"으로 쪼갠다
//
// 🔴 왜 HTML 문자열을 만들지 않고 배열을 주나:
// 흔한 구현은 text.replace(kw, `<mark>${kw}</mark>`) 후 v-html인데, 이 게시판은
// 로그인이 없어 누구나 글을 쓴다. 제목에 <img src=x onerror=...>를 넣고 올리면
// v-html이 그걸 실행한다(XSS). 지금은 Vue의 {{ }} 보간이 자동으로 escape해 주는데,
// v-html을 쓰는 순간 그 방어가 사라진다.
//
// 그래서 여기서는 자르기만 하고, 그리는 쪽이 {{ }}로 찍게 한다.
// 이 파일이 HTML을 모른다는 게 핵심이다 — 몰라야 주입될 것도 없다.

/**
 * @typedef {{ text: string, hit: boolean }} Segment
 */

/**
 * text를 keyword가 나오는 자리마다 잘라 조각 배열로 만든다.
 *
 * - 대소문자는 무시하고 찾되, text의 원래 표기를 그대로 돌려준다("Cafe" 검색 → "CAFE" 유지)
 * - 여러 번 나오면 전부 잘라낸다
 * - keyword가 비었거나 안 맞으면 조각 하나짜리 배열을 준다 → 그리는 쪽 분기가 필요 없다
 *
 * @param {unknown} text 원본 문자열 (게시글 제목)
 * @param {unknown} keyword 검색어
 * @returns {Segment[]} 이어 붙이면 원본과 정확히 같은 조각들
 */
export function splitByKeyword(text, keyword) {
  const source = String(text ?? '')
  const needle = String(keyword ?? '').trim()

  // 검색 안 하는 화면(홈)도 이 함수를 탄다. 조각 하나로 돌려주면 그쪽은 아무것도 안 바뀐다.
  if (!needle) return [{ text: source, hit: false }]

  // 🔴 소문자 사본에서 위치를 찾아 원본에서 잘라낸다.
  // 한글은 대소문자가 없고 영문은 1:1이라 두 문자열의 인덱스가 어긋나지 않는다.
  // (터키어 'İ'처럼 소문자화하며 길이가 변하는 문자는 어긋날 수 있지만,
  //  그래도 깨지는 건 잘리는 위치뿐이고 escape는 그리는 쪽이 하므로 안전은 유지된다)
  const haystack = source.toLowerCase()
  const target = needle.toLowerCase()

  const segments = []
  let cursor = 0

  for (;;) {
    const index = haystack.indexOf(target, cursor)
    if (index === -1) break

    // 맞은 조각 앞의 평범한 글자들
    if (index > cursor) segments.push({ text: source.slice(cursor, index), hit: false })

    segments.push({ text: source.slice(index, index + target.length), hit: true })
    cursor = index + target.length
  }

  // 마지막 매칭 뒤의 꼬리. 한 번도 안 맞았으면 여기서 원본 전체가 들어간다.
  if (cursor < source.length) segments.push({ text: source.slice(cursor), hit: false })

  // source가 빈 문자열이면 위 어느 분기도 타지 않는다. 빈 배열을 흘리지 않는다.
  return segments.length > 0 ? segments : [{ text: source, hit: false }]
}
