import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLibraryPost } from '@/lib/library'

export const revalidate = 0
export const dynamic = 'force-dynamic'
export const metadata = { title: '자료실' }

function fmtDate(d) {
  if (!d) return ''
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

export default async function LibraryPostPage({ params }) {
  const { id } = await params
  const post = await getLibraryPost(id)
  if (!post) notFound()
  const isImage = /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(post.fileUrl || '')
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#e8c87a' }}>LIBRARY</span>
          <h1>{post.title}</h1>
          <p>{[post.category || '자료실', fmtDate(post.published_at)].filter(Boolean).join(' · ')}</p>
        </div>
      </section>
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          {post.body ? (
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 17 }}>{post.body}</div>
          ) : post.excerpt ? (
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 17 }}>{post.excerpt}</div>
          ) : null}
          {post.fileUrl && isImage ? (
            <div style={{ marginTop: 32 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.fileUrl} alt={post.fileName || post.title} style={{ maxWidth: '100%', height: 'auto', borderRadius: 12 }} />
            </div>
          ) : null}
          <div style={{ marginTop: 36, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {post.fileUrl ? (
              <a href={post.fileUrl} target="_blank" rel="noreferrer" className="btn btn-gold">{post.fileName ? `첨부 파일 열기: ${post.fileName}` : '첨부 파일 열기 (PDF·이미지)'}</a>
            ) : null}
            {post.url ? (
              <a href={post.url} target="_blank" rel="noreferrer" className="btn btn-ghost">외부 링크 열기</a>
            ) : null}
            <Link href="/library" className="btn btn-ghost">자료실 목록으로</Link>
          </div>
        </div>
      </section>
    </>
  )
}
