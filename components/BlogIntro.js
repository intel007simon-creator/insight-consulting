import Link from 'next/link'
import { SITE } from '@/lib/site'
import styles from './BlogIntro.module.css'

const BLOG_START_YEAR = 2004

const PICKS = [
  { href: '/futuresalon', label: '미래살롱' },
  { href: '/travel', label: '세계여행' },
  { href: '/interview', label: '인터뷰' },
]

export default function BlogIntro() {
  // 2004년을 1년째로 셉니다(2026년 = 23년째). 해가 바뀌면 자동으로 올라갑니다.
  const thisYear = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()))
  const years = thisYear - BLOG_START_YEAR + 1

  return (
    <section className="section section--soft">
      <div className={`container ${styles.inner}`}>
        <div>
          <span className="eyebrow">Naver Blog · Since {BLOG_START_YEAR}</span>
          <h2 className="section-title">양성길의 세계여행</h2>
          <p className="section-lead">
            2004년부터 {years}년째 꾸준히 써 온 네이버 블로그입니다.
            블로그를 시작하고 1년 뒤인 2005년에 인싸이트컨설팅이 문을 열었습니다.
          </p>
          <div className={styles.action}>
            <a href={SITE.blog} target="_blank" rel="noreferrer" className="btn btn--primary">네이버 블로그 바로가기 ↗</a>
          </div>
        </div>

        <div className={styles.panel}>
          <p className={styles.label}>누적 방문자</p>
          <p className={styles.total}>2,900만<span>+</span></p>
          <p className={styles.note}>3천만 명을 눈앞에 두고 있습니다.</p>
          <div className={styles.picks}>
            <p>블로그에서 골라 모은 글</p>
            <div className="cats">
              {PICKS.map((p) => <Link key={p.href} href={p.href}>{p.label}</Link>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
