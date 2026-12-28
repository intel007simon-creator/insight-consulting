import { unstable_cache } from 'next/cache'
import { readLinkPreview } from './linkPreview'

// 읽은 이미지 주소는 하루 동안 기억합니다. 못 읽으면 오류를 던져, 실패가 기억되지 않고 다음에 다시 시도하게 합니다.
const readThumb = unstable_cache(async (url) => {
  const { thumbnail } = await readLinkPreview(url, 6000)
  if (!thumbnail) throw new Error('이미지가 없는 글')
  return thumbnail
}, ['naver-thumb'], { revalidate: 86400 })

function isNaverBlog(url) {
  try { return /(^|\.)blog\.naver\.com$/i.test(new URL(url).hostname) } catch { return false }
}

// 대표 이미지가 비어 있는 글은 네이버 블로그 글의 이미지로 채워서 보여 줍니다. 저장된 글은 바꾸지 않습니다.
export function withNaverThumbs(posts) {
  return Promise.all(posts.map(async (p) => {
    if (p.thumbnail || !isNaverBlog(p.naver_url)) return p
    try {
      return { ...p, thumbnail: await readThumb(p.naver_url.trim()) }
    } catch (e) {
      console.error('[naverThumb] 대표 이미지를 읽지 못함:', p.naver_url, e?.message)
      return p
    }
  }))
}
