import { ADMIN_UID } from './adminUid'
import { getAdminAuth } from './firebaseAdmin'

// Server-only. 요청의 Authorization: Bearer <Firebase ID 토큰>이 관리자 것인지 확인합니다.
export async function isAdminRequest(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '')
  const auth = getAdminAuth()
  if (!auth || !token) return false
  try {
    return (await auth.verifyIdToken(token)).uid === ADMIN_UID
  } catch {
    return false
  }
}
