export const revalidate = 60

import Link from 'next/link'
import { SITE } from '@/lib/site'
import { CATEGORIES } from '@/lib/categories'
import { getPosts } from '@/lib/supabase'
import PostCard from '@/components/PostCard'

export const metadata = {
  title: '양성길의 미래살롱 (Future Salon)',
  description: '기술을 읽고, 변화를 해석하고, 미래를 예측합니다. 미래를 바꿀 기술과 사회 변화를 기록하고 분석하는 지식 아카이브로, 그동안 네이버 블로그에 쓴 글 중에서 좋은 글을 골라 모았습니다. 카드를 클릭하면 블로그 원문으로 이동합니다.',
}

export default async function FutureSalonPage() {
  const all = await getPosts('futuresalon')
  const latest = all.slice(0, 6)
  const byCat = CATEGORIES.map((c) => ({ ...c, posts: all.filter((p) => p.category === c.slug) })).filter((c) => c.posts.length > 0)
  return (
    <>
      <section className="pagehero">
        <div className="container">
          <span className="eyebrow" style={{ color: '#e8b26a' }}>FUTURE SALON</span>
          <h1>양성길의 미래살롱</h1>
          <p>기술을 읽고, 변화를 해석하고, 미래를 예측합니다. 미래를 바꿀 기술과 사회 변화를 기록하고 분석하는 지식 아카이브로, 그동안 네이버 블로그에 쓴 글 중에서 좋은 글을 골라 모았습니다. 카드를 클릭하면 블로그 원문으로 이동합니다.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="sechead">
            <div><span className="eyebrow">Latest</span><h2>최신 글</h2></div>
            <Link href="/search" className="more-link">전체 글 검색 →</Link>
          </div>
          <div className="grid grid--3">
            {latest.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="center" style={{ marginBottom: 40 }}>
            <span className="eyebrow">Categories</span>
            <h2>카테고리별로 살펴보기</h2>
            <p className="section-lead" style={{ margin: '10px auto 0' }}>주제별로 모은 미래 인사이트 아카이브입니다.</p>
          </div>
          <div className="grid grid--3">
            {byCat.map((c) => (
              <Link key={c.slug} href={`/futuresalon/${c.slug}`} className="cat-card">
                <span className="cat-card__group">{c.group}</span>
                <h3>{c.name}</h3>
                <p>{c.desc}</p>
                <span className="cat-card__count">{c.posts.length}개의 글 →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
