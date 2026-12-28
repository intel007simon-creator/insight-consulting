import Link from 'next/link'
import { getLibraryPosts } from '@/lib/library'
import ShareableCard from '@/components/ShareableCard'
import { proxiedImageUrl } from '@/lib/imageProxy'
import { isUploadedFile } from '@/lib/libraryFile'

export const revalidate = 0
export const dynamic = 'force-dynamic'
export const metadata = {
  title: '자료실',
  description: '인싸이트컨설팅(인사이트컨설팅) 양성길 대표의 강의 자료와 글',
}

function LibraryCard({ post }) {
  const summary = post.summary || (post.body ? post.body.replace(/\s+/g, ' ').slice(0, 140) : '')
  return (
    <Link href={`/library/${post.id}`} className="postcard travelcard">
      <div className="travelcard__thumb travelcard__thumb--doc">
        {post.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={proxiedImageUrl(post.thumbnail)} alt={post.title || ''} loading="lazy" />
        ) : (
          <div className="travelcard__thumb--placeholder">자료실</div>
        )}
      </div>
      <div className="travelcard__body">
        <div className="postcard__meta">
          {post.published_at ? <span>{post.published_at}</span> : null}
          <span className="chip">자료실</span>
          {post.file_url ? <span className="chip">{isUploadedFile(post.file_url) ? 'PDF' : '첨부 파일'}</span> : null}
        </div>
        <h3>{post.title}</h3>
        {summary ? <p>{summary}</p> : null}
        <span className="travelcard__link">자세히 보기 →</span>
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
          <span className="eyebrow" style={{ color: '#a9c2f5' }}>Library · Since&nbsp;2004</span>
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
              {posts.map((p) => (
                <ShareableCard key={p.id} path={`/library/${p.id}`} title={p.title}>
                  <LibraryCard post={p} />
                </ShareableCard>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
