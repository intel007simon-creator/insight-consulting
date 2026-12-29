import Link from 'next/link'
import { SITE, PARTNERS } from '@/lib/site'
import InstallAppButton from '@/components/InstallAppButton'
import VisitorCounter from '@/components/VisitorCounter'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div>
            <div className="brand">
              <span className="footer__logo"><img src="/logo.png" alt="인싸이트컨설팅 로고" width="32" height="32" /></span>
              <span className="brand__text">
                <span className="brand__ko">{SITE.company}</span>
                <span className="brand__en">Insight Consulting</span>
              </span>
            </div>
            <p className="footer__desc">{SITE.company}(인사이트컨설팅) 대표 {SITE.ceo} · Since 2005<br />{SITE.brandEn}<br />{SITE.slogan}</p>
            <InstallAppButton className="footer__install" />
          </div>
          <div>
            <h4>회사</h4>
            <ul>
              <li><Link href="/about">회사소개</Link></li>
              <li><Link href="/profile">양성길대표</Link></li>
            </ul>
          </div>
          <div>
            <h4>미래살롱</h4>
            <ul>
              <li><Link href="/futuresalon">Future Salon</Link></li>
              <li><Link href="/search">검색</Link></li>
              <li><Link href="/library">자료실</Link></li>
              <li><Link href="/interview">인터뷰</Link></li>
              <li><Link href="/shorts">쇼츠 모음</Link></li>
            </ul>
          </div>
          <div>
            <h4>연결</h4>
            <ul>
              <li><a href={SITE.blog} target="_blank" rel="noreferrer">네이버 블로그</a></li>
              <li><a href={SITE.youtube} target="_blank" rel="noreferrer">양성길TV</a></li>
              <li><a href={SITE.facebook} target="_blank" rel="noreferrer">Facebook</a></li>
              <li><a href={SITE.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
              <li><Link href="/profile#contact">문의하기</Link></li>
            </ul>
          </div>
          <div>
            <h4>제휴 사이트</h4>
            <ul>
              {PARTNERS.map((p) => (
                <li key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {SITE.company} (Insight Consulting). All Rights Reserved.</span>
          <span>대표 {SITE.ceo} / Simon Yang · {SITE.phone}</span>
        </div>
        <VisitorCounter />
      </div>
    </footer>
  )
}
