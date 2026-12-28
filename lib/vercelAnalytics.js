// Vercel Web Analytics API (https://vercel.com/docs/analytics/web-analytics-api). Server-only.
// 토큰은 Vercel 환경변수 ANALYTICS_API_TOKEN 에만 둡니다(저장소가 공개라서).
const BASE = process.env.ANALYTICS_API_BASE || 'https://api.vercel.com'
const PROJECT = process.env.VERCEL_PROJECT_ID || 'insight-consulting'
const TEAM = process.env.ANALYTICS_TEAM_SLUG || 'simon007-s-projects'
// 토큰 하나로 부를 수 있는 횟수에 제한이 있어 같은 조회는 5분 동안 다시 부르지 않습니다.
const CACHE_SECONDS = 300

export const analyticsReady = () => Boolean(process.env.ANALYTICS_API_TOKEN)

const REASONS = {
  401: 'Vercel 토큰이 맞지 않습니다. 새 토큰으로 바꿔 주세요.',
  402: 'Vercel 요금제에서 볼 수 없는 범위입니다. 기간을 줄여 주세요.',
  403: 'Vercel 토큰이 틀렸거나 만료되었거나, 이 프로젝트를 볼 권한이 없습니다. 새 토큰으로 바꿔 주세요.',
  404: 'Vercel에서 프로젝트 통계를 찾지 못했습니다. Analytics가 켜져 있는지 확인해 주세요.',
  429: '조회를 너무 많이 했습니다. 잠시 후 다시 시도해 주세요.',
}

// kind: 'count'(합계 하나) 또는 'aggregate'(by 기준으로 묶은 행)
export async function queryVisits(kind, params) {
  const search = new URLSearchParams({ projectId: PROJECT, slug: TEAM, ...params })
  const res = await fetch(`${BASE}/v1/query/web-analytics/visits/${kind}?${search}`, {
    headers: { Authorization: `Bearer ${process.env.ANALYTICS_API_TOKEN}` },
    next: { revalidate: CACHE_SECONDS },
  })
  if (!res.ok) {
    console.error('[analytics]', res.status, (await res.text()).slice(0, 300))
    throw new Error(REASONS[res.status] || `Vercel 통계를 불러오지 못했습니다. (${res.status})`)
  }
  return (await res.json()).data
}

// OData 문자열: 작은따옴표는 두 번 써서 이스케이프
export const quote = (s) => `'${String(s).replace(/'/g, "''")}'`
