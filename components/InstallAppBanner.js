'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { shouldOfferInstall, snoozeInstallOffer } from '@/lib/installApp'
import { useInstallApp } from '@/lib/useInstallApp'
import styles from './InstallApp.module.css'

const DELAY_MS = 1500

// 메뉴를 찾지 않아도 홈페이지를 열면 저절로 뜨는 설치 안내
export default function InstallAppBanner() {
  const { installed, ready, install, guide } = useInstallApp()
  const [open, setOpen] = useState(false)
  const isAdmin = usePathname().startsWith('/admin')

  useEffect(() => {
    const timer = setTimeout(() => setOpen(shouldOfferInstall()), DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  function close() {
    snoozeInstallOffer()
    setOpen(false)
  }

  if (installed) return null
  return (
    <>
      {open && !isAdmin && (
        <aside className={styles.banner} aria-label="앱 설치 안내">
          <img src="/icon-192.png" alt="" width="46" height="46" />
          <p><strong>인싸이트컨설팅 앱</strong>아이콘 하나로 바로 여세요.</p>
          <button type="button" className={`btn btn--primary ${styles.go}`} onClick={() => { close(); install() }}>
            {ready ? '설치' : '설치 방법'}
          </button>
          <button type="button" className={styles.close} aria-label="닫기" onClick={close}>×</button>
        </aside>
      )}
      {guide}
    </>
  )
}
