import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminRequest'
import { analyticsReady } from '@/lib/vercelAnalytics'
import { isPostPath, MAX_PATHS, postDaily, siteStats } from '@/lib/visitStats'

export const runtime = 'nodejs'

const DAYS = [7, 30]
const json = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// 관리자 방문 통계. ?days=7|30, 글 하나만 볼 때는 &path=...
export async function GET(request) {
  if (!(await isAdminRequest(request))) {
    return json({ error: '관리자 로그인이 필요합니다. 로그아웃한 뒤 다시 로그인해 주세요.' }, 401)
  }
  if (!analyticsReady()) return json({ setup: true })

  const { searchParams } = new URL(request.url)
  const days = Number(searchParams.get('days'))
  const paths = searchParams.getAll('path')
  if (!DAYS.includes(days) || paths.length > MAX_PATHS || !paths.every(isPostPath)) return json({ error: '잘못된 요청입니다.' }, 400)

  try {
    return json(paths.length ? await postDaily(days, paths) : await siteStats(days))
  } catch (e) {
    return json({ error: e.message || '통계를 불러오지 못했습니다.' }, 502)
  }
}
