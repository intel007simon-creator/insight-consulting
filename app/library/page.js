import Link from 'next/link'
import { getLibraryPosts } from '@/lib/library'

export const revalidate = 0
export const dynamic = 'force-dynamic'
export const metadata = {
  title: '자료실',
  description: '인싸이트컨설팅(인사이트컨설팅) 양성길 대표의 강의 자료와 글',
}

function LibraryCard({ post }) {
  const summary = post.summary || (post.body ? post.body.replace(/\s+/g, ' ').slice(0, 140) : '')
  return (
    <Link href={`/library/${post.id}`} className="card tcard">
      <div className="tcard__media">
        {post.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.thumbnail} alt={post.title || ''} loading="lazy" />
        ) : (
          <div className="tcard__ph" aria-hidden="true">자료실</div>
        )}
      </div>
      <div className="tcard__body">
        <span className="tcard__badge">자료실</span>
        <h3 className="tcard__title">{post.title}</h3>
        {summary ? <p className="tcard__summary">{summary}</p> : null}
        <div className="tcard__meta">
          {post.published_at ? <span>{post.published_at}</span> : null}
          {post.file_url ? <span>첨부 파일</span> : null}
          <span>자세히 보기 →</span>
        </div>
      </div>
    </Link>
  )
}

export default async function Library() {
  const posts = await getLibraryPosts()
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#a9c2f5' }}>Library</span>
          <h1>자료실</h1>
          <p>강의 자료와 명함, 인싸이트컨설팅의 글을 모아 둔 공간입니다.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {posts.length === 0 ? (
            <div className="notice">
              <span className="badge">준비 중</span>
              <p style={{ marginTop: 14 }}>자료실을 준비 중입니다. 강의 자료와 글을 곧 올리겠습니다.</p>
            </div>
          ) : (
            <div className="grid grid--3">
              {posts.map((p) => <LibraryCard key={p.id} post={p} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
