import { NextResponse } from 'next/server'
import { ADMIN_UID } from '@/lib/adminUid'
import { getAdminAuth } from '@/lib/firebaseAdmin'

export const runtime = 'nodejs'

// 구글 로그인 확인. 허용할 지메일 주소는 Vercel 환경변수 ADMIN_EMAILS에만 둡니다(저장소가 공개라서).
// 여러 개면 쉼표로 구분합니다. 맞으면 고정 관리자 계정(ADMIN_UID)의 토큰을 내주고,
// Firestore·Storage 규칙은 이 계정에만 쓰기를 허용합니다.
function allowedEmails() {
  return (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
}

function fail(error, status) {
  return NextResponse.json({ error }, { status })
}

export async function POST(request) {
  const { idToken } = (await request.json().catch(() => null)) || {}
  if (!idToken || typeof idToken !== 'string') return fail('잘못된 요청입니다.', 400)

  const allowed = allowedEmails()
  if (!allowed.length) return fail('서버에 관리자 지메일(ADMIN_EMAILS)이 설정되지 않았습니다.', 500)
  const adminAuth = getAdminAuth()
  if (!adminAuth) return fail('서버에 FIREBASE_SERVICE_ACCOUNT_KEY가 설정되지 않았습니다.', 500)

  let user
  try {
    user = await adminAuth.verifyIdToken(idToken)
  } catch {
    return fail('구글 로그인을 확인하지 못했습니다. 다시 로그인해 주세요.', 401)
  }
  // 이메일만 맞고 구글로 로그인하지 않은 계정(이메일·비밀번호 가입 등)은 받지 않습니다.
  const viaGoogle = user.firebase?.sign_in_provider === 'google.com' && user.email_verified === true
  if (!viaGoogle || !allowed.includes(String(user.email || '').toLowerCase())) {
    return fail(`${user.email || '이 계정'}은(는) 관리자로 등록된 지메일이 아닙니다.`, 403)
  }

  try {
    return NextResponse.json({ token: await adminAuth.createCustomToken(ADMIN_UID) })
  } catch (e) {
    return fail('토큰 발급 실패: ' + (e.message || String(e)), 500)
  }
}
