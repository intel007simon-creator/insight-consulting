import { proxiedImageUrl } from '@/lib/imageProxy'

export default function TravelCard({ post, placeholder = '양성길의 세계여행', featuredLabel = '대표 여행기' }) {
  return (
    <a href={post.naver_url} target="_blank" rel="noreferrer" className="postcard travelcard">
      <div className="travelcard__thumb">
        {post.thumbnail
          ? <img src={proxiedImageUrl(post.thumbnail)} alt={post.title} loading="lazy" />
          : <div className="travelcard__thumb--placeholder">{placeholder}</div>}
      </div>
      <div className="travelcard__body">
        {post.is_featured && <span className="chip chip--pin" style={{ marginBottom: 8 }}>{featuredLabel}</span>}
        <h3>{post.title}</h3>
        {post.summary && <p>{post.summary}</p>}
        <span className="travelcard__link">네이버 블로그에서 보기 ↗</span>
      </div>
    </a>
  )
}
