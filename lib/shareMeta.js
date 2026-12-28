import { SITE } from './site'
import { proxiedImageUrl } from './imageProxy'

// 네이버 이미지는 핫링크가 막혀 있어 공유 미리보기에서도 우리 프록시(/api/image-proxy) 경유 주소를 씁니다.
export function ogImageUrl(url) {
  const u = proxiedImageUrl(url)
  return u.startsWith('/') ? `${SITE.domain}${u}` : u
}

// 글 주소를 카카오톡·페이스북 등에 붙였을 때 그 글의 제목·요약·사진이 미리보기로 나오게 합니다.
export function shareMetadata(post, path) {
  const { title } = post
  const description = post.summary || `${SITE.company} ${SITE.ceo}`
  const images = [post.thumbnail ? ogImageUrl(post.thumbnail) : '/og-image.png']
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'article', locale: 'ko_KR', siteName: `${SITE.company} ${SITE.ceo}`,
      title, description, url: path, images,
      ...(post.published_at ? { publishedTime: post.published_at } : {}),
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
