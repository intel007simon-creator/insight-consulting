// 크롬은 설치할 수 있게 되면 beforeinstallprompt를 한 번만 보냅니다.
// 화면 코드가 준비되기 전에 올 수도 있어서 <head>의 짧은 스크립트가 먼저 받아 둡니다.
const CHANGE = 'installapp:change'

export const CAPTURE_INSTALL_PROMPT = `
addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installPrompt=e;dispatchEvent(new Event('${CHANGE}'))});
addEventListener('appinstalled',function(){window.__installPrompt=null;window.__appInstalled=true;try{localStorage.setItem('installapp:installed','1')}catch(e){}dispatchEvent(new Event('${CHANGE}'))});
`

export function subscribeInstall(onChange) {
  const media = window.matchMedia('(display-mode: standalone)')
  window.addEventListener(CHANGE, onChange)
  media.addEventListener('change', onChange)
  return () => {
    window.removeEventListener(CHANGE, onChange)
    media.removeEventListener('change', onChange)
  }
}

export function isInstalled() {
  return Boolean(window.__appInstalled)
    || window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true
}

export function hasInstallPrompt() {
  return Boolean(window.__installPrompt)
}

// 브라우저의 설치 창을 띄웁니다. 띄울 수 없으면 false를 돌려주고, 이때는 방법을 글로 안내합니다.
export async function showInstallPrompt() {
  const prompt = window.__installPrompt
  if (!prompt) return false
  window.__installPrompt = null // 한 번만 쓸 수 있습니다.
  window.dispatchEvent(new Event(CHANGE))
  try {
    await prompt.prompt()
    return true
  } catch {
    return false
  }
}

export function detectPlatform() {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  // 카카오톡·네이버 같은 앱 안의 화면에서는 설치할 수 없습니다.
  if (/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(ua)) return ios ? 'inapp-ios' : 'inapp-android'
  if (ios) return /CriOS/.test(ua) ? 'ios-chrome' : 'ios'
  if (/Android/.test(ua)) return 'android'
  if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Firefox/.test(ua)) return 'mac-safari'
  return /Chrome\//.test(ua) ? 'desktop' : 'other'
}

// 홈페이지를 열면 저절로 뜨는 설치 안내. 닫으면 일주일 동안 다시 띄우지 않습니다.
const SNOOZE_KEY = 'installapp:snoozed'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

export function shouldOfferInstall() {
  if (isInstalled()) return false
  // 설치할 수 없는 곳(카카오톡·네이버 앱 안, 파이어폭스 등)에서는 띄우지 않습니다.
  if (!['ios', 'ios-chrome', 'android', 'mac-safari', 'desktop'].includes(detectPlatform())) return false
  try {
    if (localStorage.getItem('installapp:installed') && !hasInstallPrompt()) return false
    return Date.now() - Number(localStorage.getItem(SNOOZE_KEY) || 0) > SNOOZE_MS
  } catch {
    return false // 닫은 것을 기억할 수 없으면 매번 뜨게 되므로 띄우지 않습니다.
  }
}

export function snoozeInstallOffer() {
  try { localStorage.setItem(SNOOZE_KEY, String(Date.now())) } catch { /* 저장이 막힌 브라우저 */ }
}
