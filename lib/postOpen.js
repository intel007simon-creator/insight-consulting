// 네이버 블로그로 바로 나가는 글은 우리 홈페이지에 페이지 조회가 남지 않습니다.
// 그래서 카드를 누를 때 /go/{종류}/{글 id} 라는 가상의 페이지 조회를 Vercel 통계에 남깁니다.
// (맞춤 이벤트는 무료 요금제에서 쓸 수 없어 페이지 조회로 기록합니다. 실제로 있는 주소는 아닙니다.)
export const OPEN_PREFIX = '/go/'
export const OPEN_ROUTE = '/go/[type]/[id]'

export function openPath(type, id) {
  return `${OPEN_PREFIX}${type}/${id}`
}
