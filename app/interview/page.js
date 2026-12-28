import { SITE } from '@/lib/site'
import { getInterviewPosts } from '@/lib/interview'
import { withNaverThumbs } from '@/lib/naverThumb'
import ShareableCard from '@/components/ShareableCard'
import TravelCard from '@/components/TravelCard'

export const revalidate = 60
export const metadata = {
  title: '인터뷰',
  description: '주변인 인터뷰와 아프리카를 다녀온 선교사님들의 이야기를 소개합니다. 인싸이트컨설팅(인사이트컨설팅) 양성길 대표의 인터뷰 모음.',
}

export default async function Interview() {
  const posts = await withNaverThumbs(await getInterviewPosts())
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#a9c2f5' }}>Interview · Since&nbsp;2004</span>
          <h1>인터뷰</h1>
          <p>주변인 인터뷰와 아프리카를 다녀온 선교사님들의 이야기를 소개합니다. 카드를 클릭하면 네이버 블로그의 인터뷰 글로 이동합니다.</p>
          <div style={{ marginTop: 26 }}>
            <a href={SITE.blog} target="_blank" rel="noreferrer" className="btn btn--ghost">네이버 블로그 전체 보기 ↗</a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {posts.length === 0 ? (
            <div className="notice">
              <span className="badge">준비 중</span>
              <h3>인터뷰를 하나씩 정리하고 있습니다</h3>
              <p style={{ color: 'var(--muted)', marginTop: 8 }}>주변인 인터뷰와 아프리카 선교사님들의 인터뷰를 순차적으로 올릴 예정입니다.</p>
            </div>
          ) : (
            <div className="grid grid--3">
              {posts.map((p) => (
                <ShareableCard key={p.id} path={`/interview/${p.id}`} title={p.title}>
                  <TravelCard type="interview" post={p} />
                </ShareableCard>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
