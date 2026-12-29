import { SITE } from '@/lib/site'

// 휴대폰·PC에 앱처럼 설치할 때 쓰는 정보. short_name은 아이콘 아래에 보이는 이름입니다.
export default function manifest() {
  return {
    id: '/',
    name: `${SITE.company} ${SITE.ceo}`,
    short_name: SITE.appName,
    description: `${SITE.brand}, 인터뷰, 자료실과 양성길의 세계여행을 앱처럼 바로 엽니다.`,
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
