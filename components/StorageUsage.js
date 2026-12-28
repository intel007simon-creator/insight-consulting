'use client'
import { useEffect, useState } from 'react'
import { formatFileSize, STORAGE_LIMIT_BYTES } from '@/lib/libraryFile'

const USAGE_URL = 'https://vercel.com/simon007-s-projects/~/usage'

// 어드민 자료실 탭: PDF 저장소(Vercel Blob)를 얼마나 썼는지 보여 줍니다. refresh가 바뀌면 다시 읽습니다.
export default function StorageUsage({ load, refresh }) {
  const [usage, setUsage] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    load().then(
      (u) => { if (live) { setUsage(u); setError('') } },
      (e) => { if (live) setError(e.message) },
    )
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load는 고정된 함수입니다.
  }, [refresh])

  const percent = usage ? (usage.bytes / STORAGE_LIMIT_BYTES) * 100 : 0
  const left = usage ? Math.max(0, STORAGE_LIMIT_BYTES - usage.bytes) : 0
  const level = percent >= 95 ? ' is-full' : percent >= 80 ? ' is-high' : ''

  return (
    <div className="storage">
      <div className="storage__head">
        <strong>PDF 저장소</strong>
        {usage && !error ? <span>{usage.bytes ? formatFileSize(usage.bytes) : '0MB'} / 1GB 사용 ({percent > 0 && percent < 1 ? '1% 미만' : `${Math.round(percent)}%`})</span> : null}
      </div>
      {error ? <p>{error}</p> : !usage ? <p>사용량 확인 중…</p> : (
        <>
          <div className={`storage__bar${level}`} role="progressbar" aria-label="PDF 저장소 사용량" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(percent))}>
            <span style={{ width: `${Math.min(100, percent)}%` }} />
          </div>
          <p>
            PDF {usage.count}개 · 남은 공간 {left ? formatFileSize(left) : '없음'}
            {level ? <strong> · 한도를 넘으면 30일 동안 PDF를 쓸 수 없으니 안 쓰는 PDF를 지워 주세요.</strong> : null}
          </p>
        </>
      )}
      <p>내려받기(월 10GB까지) 등 전체 사용량은 <a href={USAGE_URL} target="_blank" rel="noreferrer">Vercel에서 보기 ↗</a></p>
    </div>
  )
}
