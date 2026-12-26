import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getAdminDb } from '@/lib/firebaseAdmin'

export const dynamic = 'force-dynamic'

function kstToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export async function GET() {
  const today = kstToday()
  try {
    const db = getAdminDb()
    if (!db) return NextResponse.json({ today: 0, total: 0 })
    const cookieStore = await cookies()
    const alreadyCounted = cookieStore.get('ic_visited')?.value === today
    const ref = db.collection('site_stats').doc('visitors')
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref)
      const data = snap.exists ? snap.data() : {}
      const days = data.days || {}
      let total = Number(data.total || 0)
      let todayCount = Number(days[today] || 0)
      if (!alreadyCounted) {
        total += 1
        todayCount += 1
        tx.set(ref, { total, days: { ...days, [today]: todayCount }, updatedAt: new Date() }, { merge: true })
      }
      return { today: todayCount, total }
    })
    const res = NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
    if (!alreadyCounted) {
      res.cookies.set('ic_visited', today, {
        path: '/',
        maxAge: 60 * 60 * 24,
        sameSite: 'lax',
      })
    }
    return res
  } catch (e) {
    console.error('visitors counter failed', e)
    return NextResponse.json({ today: 0, total: 0 })
  }
}
