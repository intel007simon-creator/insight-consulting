import { cache } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLibraryPost } from '@/lib/library'
import { formatFileSize, isUploadedFile } from '@/lib/libraryFile'
import { shareMetadata } from '@/lib/shareMeta'
import CopyLinkButton from '@/components/CopyLinkButton'

export const revalidate = 0
export const dynamic = 'force-dynamic'

const loadPost = cache(getLibraryPost)

export async function generateMetadata({ params }) {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) return { title: '글을 찾을 수 없습니다' }
  return shareMetadata(post, `/library/${post.id}`)
}

export default async function LibraryPostPage({ params }) {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) notFound()
  const fileUrl = post.file_url || ''
  const uploaded = isUploadedFile(fileUrl)
  const size = formatFileSize(post.file_size)
  const isImage = /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(fileUrl)
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#a9c2f5' }}>Library</span>
          <h1>{post.title}</h1>
          {post.published_at ? <p>{post.published_at}</p> : null}
        </div>
      </section>
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          {post.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.thumbnail} alt={post.title || ''} style={{ maxWidth: '100%', height: 'auto', borderRadius: 12, marginBottom: 28 }} />
          ) : null}
          {(post.body || post.summary) ? (
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 17 }}>{post.body || post.summary}</div>
          ) : null}
          {fileUrl && isImage ? (
            <div style={{ marginTop: 32 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl} alt={post.file_name || post.title || ''} style={{ maxWidth: '100%', height: 'auto', borderRadius: 12 }} />
            </div>
          ) : null}
          <div style={{ marginTop: 36, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {uploaded ? (
              <>
                <a href={fileUrl} target="_blank" rel="noreferrer" className="btn btn--primary">PDF 보기{size ? ` (${size})` : ''}</a>
                <a href={`${fileUrl}?download=1`} className="btn btn--outline">내려받기</a>
              </>
            ) : fileUrl ? (
              <a href={fileUrl} target="_blank" rel="noreferrer" className="btn btn--primary">{post.file_name ? `첨부 파일 열기: ${post.file_name}` : '첨부 파일 열기 (PDF·이미지)'}</a>
            ) : null}
            {post.naver_url ? (
              <a href={post.naver_url} target="_blank" rel="noreferrer" className="btn btn--outline">외부 링크 열기</a>
            ) : null}
            <CopyLinkButton path={`/library/${post.id}`} />
            <Link href="/library" className="btn btn--outline">자료실 목록으로</Link>
          </div>
        </div>
      </section>
    </>
  )
}
