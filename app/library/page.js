import Link from 'next/link'
import { SITE } from '@/lib/site'
import { getLibraryPosts } from '@/lib/library'

export const revalidate = 0
export const dynamic = 'force-dynamic'
export const metadata = {
  title: '자료실',
  description: '인싸이트컨설팅(인사이트컨설팅) 양성길 대표의 강의 자료와 글',
}

function fmtDate(d) {
  if (!d) return ''
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

export default async function Library() {
  const posts = await getLibraryPosts()
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#e8c87a' }}>LIBRARY</span>
          <h1>자료실</h1>
          <p>강의 자료와 명함, 인싸이트컨설팅의 글을 모아 둔 공간입니다.</p>
          <div style={{ marginTop: 26 }}>
            <a href={SITE.blog} target="_blank" rel="noreferrer" className="btn btn-gold">네이버 블로그</a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {posts.length === 0 ? (
            <div className="comingsoon">
              <h2>준비 중입니다</h2>
              <p>자료실에 올릴 글을 준비하고 있습니다.</p>
            </div>
          ) : (
            <div className="postgrid">
              {posts.map((p) => (
                <Link key={p.id} href={`/library/${p.id}`} className="postcard">
                  <div className="thumb thumb-fallback"><span>{p.category || '자료실'}</span></div>
                  <div className="postbody">
                    <div className="postmeta"><span>{fmtDate(p.published_at)}</span><span className="chip">{p.category || '자료실'}</span>{p.fileUrl ? <span className="chip">첨부 파일</span> : null}</div>
                    <h3>{p.title}</h3>
                    {(p.excerpt || p.body) ? <p>{p.excerpt || p.body.slice(0, 140)}</p> : null}
                    <span className="postmore">자세히 보기 →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
