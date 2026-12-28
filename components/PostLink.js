'use client'
import { pageview } from '@vercel/analytics'
import { openPath, OPEN_ROUTE } from '@/lib/postOpen'

// 네이버 블로그 글을 새 창으로 여는 카드 링크. 누른 횟수를 어드민 방문 통계에서 글별로 볼 수 있습니다.
export default function PostLink({ type, id, href, children }) {
  const count = () => { if (id) pageview({ route: OPEN_ROUTE, path: openPath(type, id) }) }
  return (
    <a href={href} target="_blank" rel="noreferrer" className="postcard travelcard"
      onClick={count} onAuxClick={(e) => { if (e.button === 1) count() }}>
      {children}
    </a>
  )
}
