'use client'
import { useInstallApp } from '@/lib/useInstallApp'
import styles from './InstallApp.module.css'

export default function InstallAppButton({ className }) {
  const { installed, install, guide } = useInstallApp()
  if (installed) return null // 이미 앱으로 열었으면 숨깁니다.
  return (
    <>
      <button type="button" className={`${styles.button} ${className || ''}`} onClick={install}>앱으로 설치</button>
      {guide}
    </>
  )
}
