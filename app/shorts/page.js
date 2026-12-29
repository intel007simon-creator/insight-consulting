import { SITE } from '@/lib/site'
import { listShorts } from '@/lib/shorts'
import ShortsGrid from '@/components/ShortsGrid'

export const revalidate = 60
export const metadata = {
  title: '쇼츠 모음',
  description: '인싸이트컨설팅(인사이트컨설팅) 양성길 대표가 유튜브 양성길TV, 인스타그램, 페이스북, 네이버 클립에 올린 짧은 영상 모음.',
}

async function loadShorts() {
  try {
    return await listShorts()
  } catch (e) {
    console.error('[shorts] 읽기 실패', e)
    return []
  }
}

export default async function Shorts() {
  const shorts = await loadShorts()
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#a9c2f5' }}>Shorts</span>
          <h1>쇼츠 모음</h1>
          <p>유튜브, 인스타그램, 페이스북, 네이버 클립에 올린 짧은 영상을 한곳에 모았습니다.</p>
          <div style={{ marginTop: 26 }}>
            <a href={SITE.youtube} target="_blank" rel="noreferrer" className="btn btn--ghost">유튜브 양성길TV ↗</a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {shorts.length === 0 ? (
            <div className="notice">
              <span className="badge">준비 중</span>
              <h3>쇼츠를 준비하고 있습니다</h3>
              <p style={{ color: 'var(--muted)', marginTop: 8 }}>짧은 영상을 곧 올리겠습니다.</p>
            </div>
          ) : <ShortsGrid shorts={shorts} />}
        </div>
      </section>
    </>
  )
}
