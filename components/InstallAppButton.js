'use client'
import { useRef, useState, useSyncExternalStore } from 'react'
import { SITE } from '@/lib/site'
import { detectPlatform, isInstalled, showInstallPrompt, subscribeInstall } from '@/lib/installApp'
import styles from './InstallAppButton.module.css'

const HOST = new URL(SITE.domain).host

const GUIDES = {
  ios: [
    '화면의 공유 버튼(네모에서 화살표가 위로 나온 모양)을 누릅니다. 안 보이면 ⋯ 또는 주소창 옆 메뉴를 먼저 누르세요.',
    '목록을 아래로 내려 "홈 화면에 추가"를 누릅니다.',
    '"웹 앱으로 열기"가 보이면 켜 두고 "추가"를 누릅니다.',
  ],
  android: [
    '브라우저의 메뉴 버튼(⋮ 또는 ≡)을 누릅니다.',
    '"홈 화면에 추가" 또는 "앱 설치"를 누릅니다.',
    '나오는 창에서 "설치" 또는 "추가"를 누릅니다.',
  ],
  'mac-safari': [
    '화면 맨 위 메뉴에서 "파일"을 누릅니다.',
    '"Dock에 추가"를 누릅니다.',
    '"추가"를 누르면 Dock에 아이콘이 생깁니다.',
  ],
  desktop: [
    '크롬이나 엣지로 이 홈페이지를 엽니다.',
    '주소창 오른쪽의 설치 아이콘을 누릅니다. 안 보이면 브라우저 메뉴(⋮ 또는 ⋯)에서 설치 항목을 찾으세요.',
    '"설치"를 누릅니다.',
  ],
  'inapp-ios': [
    '지금 보시는 앱 안에서는 설치할 수 없습니다. 먼저 Safari를 엽니다.',
    `주소창에 ${HOST}을 입력합니다.`,
    '메뉴에서 "앱으로 설치"를 다시 누르면 다음 순서가 나옵니다.',
  ],
  'inapp-android': [
    '지금 보시는 앱 안에서는 설치할 수 없습니다. 먼저 크롬이나 삼성 인터넷을 엽니다.',
    `주소창에 ${HOST}을 입력합니다.`,
    '메뉴에서 "앱으로 설치"를 다시 누릅니다.',
  ],
}

export default function InstallAppButton({ className }) {
  // 이미 앱으로 열었으면 버튼을 숨깁니다.
  const installed = useSyncExternalStore(subscribeInstall, isInstalled, () => false)
  const [platform, setPlatform] = useState('desktop')
  const dialog = useRef(null)

  async function install() {
    if (await showInstallPrompt()) return
    setPlatform(detectPlatform())
    dialog.current?.showModal()
  }

  if (installed) return null

  return (
    <>
      <button type="button" className={`${styles.button} ${className || ''}`} onClick={install}>앱으로 설치</button>
      <dialog ref={dialog} className={styles.dialog} aria-label="앱으로 설치하는 방법"
        onClick={(e) => { if (e.target === dialog.current) dialog.current.close() }}>
        <div className={styles.body}>
          <div className={styles.head}>
            <img src="/icon-192.png" alt="" width="52" height="52" />
            <div>
              <h2>앱으로 설치하는 방법</h2>
              <p>아이콘을 누르면 홈페이지가 바로 열립니다.</p>
            </div>
          </div>
          <ol>{GUIDES[platform].map((step) => <li key={step}>{step}</li>)}</ol>
          <button type="button" className="btn btn--primary" onClick={() => dialog.current.close()}>확인</button>
        </div>
      </dialog>
    </>
  )
}
