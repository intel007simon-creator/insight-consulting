// 쇼츠 모음에 넣을 수 있는 영상 주소의 규칙. 화면과 서버가 함께 씁니다.
const PLATFORM_LABELS = { youtube: '유튜브', instagram: '인스타그램', facebook: '페이스북', naver: '네이버 클립' }

const onHost = (host, ...domains) => domains.some((d) => host === d || host.endsWith(`.${d}`))

function toUrl(input) {
  const raw = String(input || '').trim()
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    url.protocol = 'https:'
    return url
  } catch {
    return null
  }
}

function youtube(url, parts) {
  const id = url.hostname === 'youtu.be' ? parts[0] : parts[0] === 'shorts' ? parts[1] : url.searchParams.get('v')
  if (!/^[A-Za-z0-9_-]{11}$/.test(id || '')) return null
  return {
    id,
    url: `https://www.youtube.com/shorts/${id}`,
    embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
  }
}

function instagram(url, parts) {
  if (parts[0] === 'share' && parts.length > 1) return { url: `https://www.instagram.com/${parts.join('/')}/`, embed: null }
  const at = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p))
  const code = parts[at + 1]
  if (at < 0 || !/^[A-Za-z0-9_-]{5,}$/.test(code || '')) return null
  const page = `https://www.instagram.com/${parts[at] === 'p' ? 'p' : 'reel'}/${code}/`
  return { url: page, embed: `${page}embed/` }
}

// '공유'로 복사한 짧은 주소(fb.watch, /share/)는 재생창에서 열 수 없어, 원래 주소를 찾지 못하면(lib/shorts.js) 페이스북으로 보냅니다.
function facebook(url, parts) {
  const id = parts[0] === 'reel' ? parts[1] : parts[0] === 'watch' ? url.searchParams.get('v') : parts[1] === 'videos' ? parts.at(-1) : null
  if (/^\d+$/.test(id || '')) {
    const page = `https://www.facebook.com/${parts[1] === 'videos' ? `${parts[0]}/videos` : 'reel'}/${id}/`
    return { url: page, embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(page)}&show_text=false&autoplay=true` }
  }
  const isShare = url.hostname === 'fb.watch' ? parts[0] : parts[0] === 'share' && parts[1]
  return isShare ? { url: `https://${url.hostname}/${parts.join('/')}/`, embed: null } : null
}

// 네이버는 다른 사이트 안에서 재생할 수 있는지 확인되지 않아 네이버로 보냅니다.
const naver = (url, parts) => (parts.length ? { url: url.href, embed: null } : null)

// 블로그 글 칸에 잘못 넣은 영상 주소인지 확인합니다. naver.me는 블로그 글일 수도 있어 제외합니다.
export function isVideoLink(input) {
  const link = parseShort(input)
  return Boolean(link) && (link.platform !== 'naver' || new URL(link.url).hostname === 'clip.naver.com')
}

// 영상 주소를 읽어 { platform, label, url, embed }를 돌려줍니다. embed가 없으면 누를 때 그 서비스로 이동합니다.
export function parseShort(input) {
  const url = toUrl(input)
  if (!url) return null
  const host = url.hostname
  const [platform, read] = onHost(host, 'youtube.com', 'youtu.be') ? ['youtube', youtube]
    : onHost(host, 'instagram.com') ? ['instagram', instagram]
    : onHost(host, 'facebook.com', 'fb.watch') ? ['facebook', facebook]
    : onHost(host, 'naver.com', 'naver.me') ? ['naver', naver]
    : []
  const found = read?.(url, url.pathname.split('/').filter(Boolean))
  return found ? { platform, label: PLATFORM_LABELS[platform], ...found } : null
}
