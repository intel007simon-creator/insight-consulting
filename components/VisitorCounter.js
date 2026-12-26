'use client'

import { useEffect, useState } from 'react'

export default function VisitorCounter() {
  const [counts, setCounts] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/visitors', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setCounts(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  if (!counts) return null

  return (
    <p style={{ fontSize: 13, opacity: 0.75, marginTop: 8 }}>
      오늘 방문자 {Number(counts.today || 0).toLocaleString('ko-KR')} · 누적 방문자{' '}
      {Number(counts.total || 0).toLocaleString('ko-KR')}
    </p>
  )
}
