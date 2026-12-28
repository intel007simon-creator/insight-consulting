// 서버에서 외부 URL(네이버 블로그 등)을 대신 가져와 og:title/og:description/og:image를 추출합니다.
// 브라우저에서 직접 요청하면 CORS에 막히기 때문에 어드민 폼이 이 라우트를 통해 호출합니다.
import { readLinkPreview } from '@/lib/linkPreview'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const rawUrl = searchParams.get('url')
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    return Response.json({ error: '올바른 URL을 입력해 주세요.' }, { status: 400 })
  }
  try {
    return Response.json({ ...(await readLinkPreview(rawUrl)), sourceUrl: rawUrl })
  } catch (e) {
    if (e.status) return Response.json({ error: e.message }, { status: e.status })
    return Response.json({ error: '링크를 읽는 중 오류가 발생했습니다: ' + e.message }, { status: 500 })
  }
}
