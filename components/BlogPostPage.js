import Link from 'next/link'
import { proxiedImageUrl } from '@/lib/imageProxy'
import CopyLinkButton from './CopyLinkButton'

// 네이버 블로그 글 한 편의 공유용 페이지. 본문은 싣지 않고 사진·제목·요약만 보여 준 뒤 원문으로 안내합니다.
export default function BlogPostPage({ post, path, listHref, listLabel }) {
  return (
    <article className="section">
      <div className="container prose">
        <div style={{ marginBottom: 18 }}>
          <Link href={listHref} style={{ color: 'var(--blue-700)', fontWeight: 600 }}>← {listLabel}</Link>
        </div>
        <h1 style={{ fontSize: 'clamp(1.7rem,4vw,2.5rem)', lineHeight: 1.25 }}>{post.title}</h1>
        {post.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={proxiedImageUrl(post.thumbnail)} alt={post.title}
            style={{ width: '100%', marginTop: 24, borderRadius: 'var(--radius)', border: '1px solid var(--line)', display: 'block' }} />
        )}
        {post.summary && <p style={{ marginTop: 24 }}>{post.summary}</p>}
        <div style={{ marginTop: 28, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {post.naver_url && (
            <a href={post.naver_url} target="_blank" rel="noreferrer" className="btn btn--primary">네이버 블로그에서 전체 글 보기 ↗</a>
          )}
          <CopyLinkButton path={path} />
        </div>
      </div>
    </article>
  )
}
