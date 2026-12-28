// 외부 글(네이버 블로그 등)의 제목·요약·대표 이미지를 og 태그에서 읽습니다. 서버에서만 씁니다.
import { decodeEntities } from './decodeEntities'

function decodeEntitiesTrim(s) {
  if (!s) return s
  return decodeEntities(s).trim()
}

function extractMeta(html, keys) {
  const metaTags = html.match(/<meta\s+[^>]*>/gi) || []
  const result = {}
  for (const tag of metaTags) {
    const propMatch = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)
    const contentMatch = tag.match(/content\s*=\s*["']([^"']*)["']/i)
    if (!propMatch || !contentMatch) continue
    const key = propMatch[1].toLowerCase()
    if (keys.includes(key) && !result[key]) result[key] = contentMatch[1]
  }
  return result
}

// blog.naver.com 의 글 페이지는 프레임셋(frameset) 구조라서 최상위 HTML에는
// 실제 글의 og:title/og:image가 들어있지 않고, 블로그 전체에 대한 일반 정보만 담겨 있다.
// m.blog.naver.com(모바일 버전)은 프레임 없이 글 내용을 그대로 서버에서 렌더링하므로
// 해당 글의 실제 제목·썸네일이 og 태그에 정확히 들어있다. 그래서 데스크톱 주소가 오면
// 모바일 주소로 바꿔서 가져온다 — 글 제목·썸네일을 "그대로" 가져오기 위한 핵심 처리.
function normalizeNaverUrl(inputUrl) {
  try {
    const u = new URL(inputUrl)
    if (/(^|\.)blog\.naver\.com$/i.test(u.hostname) && u.hostname !== 'm.blog.naver.com') {
      u.hostname = 'm.blog.naver.com'
    }
    return u.toString()
  } catch {
    return inputUrl
  }
}

export async function readLinkPreview(rawUrl, timeout = 12000) {
  const res = await fetch(normalizeNaverUrl(rawUrl), {
    redirect: 'follow',
    cache: 'no-store',
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept-Language': 'ko-KR,ko;q=0.9',
    },
    signal: AbortSignal.timeout(timeout),
  })
  if (!res.ok) throw Object.assign(new Error(`원문을 가져오지 못했습니다 (HTTP ${res.status})`), { status: 502 })
  const html = await res.text()

  const meta = extractMeta(html, ['og:title', 'og:description', 'og:image', 'twitter:title', 'twitter:description', 'twitter:image'])
  const titleTagMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i)

  const title = decodeEntitiesTrim(meta['og:title'] || meta['twitter:title'] || (titleTagMatch ? titleTagMatch[1] : '')) || ''
  const summary = decodeEntitiesTrim(meta['og:description'] || meta['twitter:description'] || '') || ''
  let thumbnail = decodeEntitiesTrim(meta['og:image'] || meta['twitter:image'] || '') || ''
  if (thumbnail && thumbnail.startsWith('//')) thumbnail = 'https:' + thumbnail

  return { title, summary, thumbnail }
}
