'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAdminUser } from '@/lib/useAdminUser'
import styles from './AdminNav.module.css'

const ITEMS = [
  { href: '/admin', label: '글 등록' },
  { href: '/admin/stats', label: '방문 통계' },
]

export default function AdminNav() {
  const user = useAdminUser()
  const pathname = usePathname()
  if (!user) return null
  return (
    <nav className={styles.nav} aria-label="관리자 메뉴">
      <div className="container">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} aria-current={pathname === i.href ? 'page' : undefined}>{i.label}</Link>
        ))}
      </div>
    </nav>
  )
}
