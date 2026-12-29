// 얼굴 인식 로그인의 브라우저 쪽 코드
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser'

const API = '/api/admin/passkey'
const DEVICE_KEY = 'admin:passkey' // 이 기기에서 얼굴 인식을 쓴 적이 있다는 표시
const FRESH_MS = 4 * 60 * 1000 // 서버의 문제는 5분 뒤 만료됩니다.

export const passkeySupported = () => browserSupportsWebAuthn()

export function hasPasskeyHere() {
  try { return localStorage.getItem(DEVICE_KEY) === '1' } catch { return false }
}
function forgetPasskey() {
  try { localStorage.removeItem(DEVICE_KEY) } catch { /* 저장이 막힌 브라우저 */ }
}
function rememberPasskey() {
  try { localStorage.setItem(DEVICE_KEY, '1') } catch { /* 저장이 막힌 브라우저 */ }
}

export async function passkeyCall(action, body, headers) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || '요청을 처리하지 못했습니다.'), { status: res.status })
  return data
}

// 버튼을 누르는 즉시 얼굴 인식이 뜨도록 문제를 미리 받아 둡니다.
let ready = null
export function prepareLogin() {
  if (!ready || Date.now() - ready.at > FRESH_MS) {
    const mine = { at: Date.now(), options: passkeyCall('login-options') }
    mine.options.catch(() => { if (ready === mine) ready = null })
    ready = mine
  }
  return ready.options
}

// 관리자 토큰을 돌려줍니다. 사용자가 취소했으면 null
export async function loginWithPasskey() {
  const optionsJSON = await prepareLogin()
  ready = null
  let response
  try {
    response = await startAuthentication({ optionsJSON })
  } catch (e) {
    if (e.name === 'NotAllowedError' || e.name === 'AbortError') return null
    throw e
  }
  try {
    const { token } = await passkeyCall('login', { response })
    rememberPasskey()
    return token
  } catch (e) {
    if (e.status === 403) forgetPasskey() // 서버에서 지워진 등록이라 저절로 다시 띄우지 않습니다.
    throw e
  }
}

function deviceLabel() {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return '아이폰'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return '아이패드'
  if (/Android/.test(ua)) return '안드로이드'
  if (/Macintosh/.test(ua)) return '맥'
  return /Windows/.test(ua) ? '윈도우 PC' : '기기'
}

// 등록했으면 true, 사용자가 취소했으면 false
export async function registerPasskey(headers) {
  const optionsJSON = await passkeyCall('register-options', {}, headers)
  let response
  try {
    response = await startRegistration({ optionsJSON })
  } catch (e) {
    // 같은 Apple 계정의 다른 기기에서 이미 등록해 이 기기에도 들어와 있는 경우입니다.
    if (e.name === 'InvalidStateError') { rememberPasskey(); return true }
    if (e.name === 'NotAllowedError' || e.name === 'AbortError') return false
    throw e
  }
  await passkeyCall('register', { response, label: deviceLabel() }, headers)
  rememberPasskey()
  return true
}
