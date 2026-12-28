import { salonCategoryPath } from './categories'
import { getPosts } from './data'
import { getTravelPosts } from './travel'
import { getInterviewPosts } from './interview'
import { getLibraryPosts } from './library'
import { openPath, OPEN_PREFIX } from './postOpen'
import { queryVisits, quote } from './vercelAnalytics'

const DAY = 86400000
// 글 하나에 딸린 주소 수. 필터 길이 제한(2048자)을 넘지 않게 합니다.
export const MAX_PATHS = 4
// 관리자 화면과 글 클릭 기록(/go/)은 홈페이지 방문 수에서 뺍니다.
const SITE_FILTER = `not startswith(requestPath, '/admin') and not startswith(requestPath, '${OPEN_PREFIX}')`
const PAGE_PREFIXES = ['/futuresalon/', '/travel/', '/interview/', '/library/']

const decode = (s) => { try { return decodeURIComponent(s) } catch { return s } }

// Vercel은 하루를 UTC로 나눕니다(한국 시간 오전 9시 ~ 다음 날 오전 9시).
function range(days) {
  const end = Math.floor(Date.now() / DAY) * DAY
  const dates = Array.from({ length: days }, (_, i) => new Date(end - (days - 1 - i) * DAY).toISOString().slice(0, 10))
  return { dates, since: dates[0], until: dates[days - 1] }
}

// 방문이 없는 날도 0으로 채웁니다.
async function daily({ dates, since, until }, filter) {
  const rows = await queryVisits('aggregate', { by: 'day', since, until, filter, limit: '100' })
  const byDate = new Map(rows.map((r) => [String(r.timestamp).slice(0, 10), r]))
  return dates.map((date) => ({
    date, pageviews: byDate.get(date)?.pageviews || 0, visitors: byDate.get(date)?.visitors || 0,
  }))
}

// 주소별 조회는 일자별 조회와 달리 until 날짜의 0시(UTC) 무렵까지만 세므로, 오늘이 들어가도록 다음 날까지로 부릅니다.
async function byPath({ since, until }, filter) {
  const next = new Date(Date.parse(until) + DAY).toISOString().slice(0, 10)
  const rows = await queryVisits('aggregate', { by: 'requestPath', since, until: next, filter, limit: '100' })
  return rows.filter((r) => String(r.requestPath).startsWith('/'))
}

async function publishedPosts() {
  const [salon, travel, interview, library] = await Promise.all([getPosts(), getTravelPosts(), getInterviewPosts(), getLibraryPosts()])
  return [
    ...salon.map((p) => ({ type: 'salon', id: p.id, title: p.title, date: p.published_at, page: `/futuresalon/${salonCategoryPath(p.category)}/${p.slug}` })),
    ...travel.map((p) => ({ type: 'travel', id: p.id, title: p.title, date: p.published_at, page: `/travel/${p.id}` })),
    ...interview.map((p) => ({ type: 'interview', id: p.id, title: p.title, date: p.published_at, page: `/interview/${p.id}` })),
    ...library.map((p) => ({ type: 'library', id: p.id, title: p.title, date: p.published_at, page: `/library/${p.id}` })),
  ]
}

// 글마다 홈페이지에서 읽은 수(reads)와 네이버로 나간 수(opens)를 합칩니다. 조회가 많은 순서, 같으면 최신 글 먼저.
export function mergePosts(posts, readRows, openRows) {
  const readable = readRows.map((r) => ({ ...r, path: decode(r.requestPath) }))
  const sum = (rows) => rows.reduce((n, r) => n + r.pageviews, 0)
  return posts.map(({ type, id, title, date, page }) => {
    // 미래살롱 글은 슬러그 주소와 글 ID 주소(주소 복사 버튼, 분류가 바뀌어도 열림) 두 가지로 읽힙니다.
    const isSalonId = (path) => type === 'salon' && path.startsWith('/futuresalon/') && path.endsWith(`/${id}`)
    const read = readable.filter((r) => r.path === page || isSalonId(r.path))
    const open = openRows.filter((r) => decode(r.requestPath) === openPath(type, id))
    return {
      key: `${type}/${id}`, type, title: title || '(제목 없음)', date: String(date || ''),
      reads: sum(read), opens: sum(open), total: sum(read) + sum(open),
      paths: [...read, ...open].map((r) => r.requestPath).slice(0, MAX_PATHS), // 글 하나의 일자별 조회에 그대로 씁니다
    }
  }).sort((a, b) => b.total - a.total || b.date.localeCompare(a.date))
}

export async function siteStats(days) {
  const r = range(days)
  const [dailyRows, total, readRows, openRows, posts] = await Promise.all([
    daily(r, SITE_FILTER),
    queryVisits('count', { since: r.since, until: r.until, filter: SITE_FILTER }),
    byPath(r, PAGE_PREFIXES.map((p) => `startswith(requestPath, '${p}')`).join(' or ')),
    byPath(r, `startswith(requestPath, '${OPEN_PREFIX}')`),
    publishedPosts(),
  ])
  return {
    daily: dailyRows,
    total: { pageviews: total.pageviews || 0, visitors: total.visitors || 0 },
    posts: mergePosts(posts, readRows, openRows),
  }
}

export const isPostPath = (p) => [...PAGE_PREFIXES, OPEN_PREFIX].some((x) => p.startsWith(x))

export async function postDaily(days, paths) {
  return { daily: await daily(range(days), paths.map((p) => `requestPath eq ${quote(p)}`).join(' or ')) }
}
