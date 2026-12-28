import { getPosts } from './data'
import { getTravelPosts } from './travel'
import { getInterviewPosts } from './interview'
import { getLibraryPosts } from './library'
import { openPath, OPEN_PREFIX } from './postOpen'
import { queryVisits, quote } from './vercelAnalytics'

const DAY = 86400000
// 관리자 화면과 글 클릭 기록(/go/)은 홈페이지 방문 수에서 뺍니다.
const SITE_FILTER = `not startswith(requestPath, '/admin') and not startswith(requestPath, '${OPEN_PREFIX}')`
const PAGE_PREFIXES = ['/futuresalon/', '/library/']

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

async function byPath({ since, until }, filter) {
  const rows = await queryVisits('aggregate', { by: 'requestPath', since, until, filter, limit: '100' })
  return rows.filter((r) => String(r.requestPath).startsWith('/'))
}

async function publishedPosts() {
  const [salon, travel, interview, library] = await Promise.all([getPosts(), getTravelPosts(), getInterviewPosts(), getLibraryPosts()])
  return [
    ...salon.map((p) => ({ type: 'salon', id: p.id, title: p.title, page: `/futuresalon/${p.category}/${p.slug}` })),
    ...travel.map((p) => ({ type: 'travel', id: p.id, title: p.title })),
    ...interview.map((p) => ({ type: 'interview', id: p.id, title: p.title })),
    ...library.map((p) => ({ type: 'library', id: p.id, title: p.title, page: `/library/${p.id}` })),
  ]
}

// 글마다 홈페이지에서 읽은 수(reads)와 네이버로 나간 수(opens)를 합칩니다.
export function mergePosts(posts, readRows, openRows) {
  const reads = new Map(readRows.map((r) => [decode(r.requestPath), r]))
  const opens = new Map(openRows.map((r) => [decode(r.requestPath), r]))
  return posts.map(({ type, id, title, page }) => {
    const read = page && reads.get(page)
    const open = opens.get(openPath(type, id))
    return {
      key: `${type}/${id}`, type, title: title || '(제목 없음)',
      reads: read?.pageviews || 0, opens: open?.pageviews || 0,
      total: (read?.pageviews || 0) + (open?.pageviews || 0),
      paths: [read, open].filter(Boolean).map((r) => r.requestPath), // 글 하나의 일자별 조회에 그대로 씁니다
    }
  }).sort((a, b) => b.total - a.total)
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
