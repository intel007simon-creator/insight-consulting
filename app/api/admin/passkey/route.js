import { ADMIN_UID } from '@/lib/adminUid'
import { isAdminRequest } from '@/lib/adminRequest'
import { getAdminAuth } from '@/lib/firebaseAdmin'
import { checkLogin, deletePasskey, listPasskeys, loginOptions, registrationOptions, saveRegistration } from '@/lib/passkeys'

export const runtime = 'nodejs'

const fail = (error, status) => Response.json({ error }, { status })

// 로그인 전에도 부를 수 있는 것은 이 둘뿐입니다. 나머지는 구글이나 얼굴 인식으로 이미 로그인한 관리자만 됩니다.
const PUBLIC = {
  'login-options': async () => Response.json(await loginOptions()),
  login: async ({ response }) => {
    const result = await checkLogin(response)
    if (result === 'unknown') return fail('홈페이지에서 지워진 얼굴 인식입니다. 구글로 로그인한 뒤 다시 등록해 주세요.', 403)
    if (result !== 'ok') return fail('얼굴 인식을 확인하지 못했습니다. 다시 눌러 주세요.', 401)
    return Response.json({ token: await getAdminAuth().createCustomToken(ADMIN_UID) })
  },
}
const ADMIN = {
  list: async () => Response.json({ passkeys: await listPasskeys() }),
  'register-options': async () => Response.json(await registrationOptions()),
  register: async ({ response, label }) => {
    const ok = await saveRegistration(response, String(label || '기기').slice(0, 40))
    return ok ? Response.json({ ok: true }) : fail('얼굴 인식을 등록하지 못했습니다. 다시 눌러 주세요.', 400)
  },
  delete: async ({ id }) => {
    if (!/^[0-9a-f]{64}$/.test(id || '')) return fail('등록된 기기를 찾을 수 없습니다.', 400)
    await deletePasskey(id)
    return Response.json({ ok: true })
  },
}

export async function POST(request) {
  const body = (await request.json().catch(() => null)) || {}
  const isPublic = Object.hasOwn(PUBLIC, body.action)
  if (!isPublic && !Object.hasOwn(ADMIN, body.action)) return fail('잘못된 요청입니다.', 400)
  if (!isPublic && !(await isAdminRequest(request))) {
    return fail('관리자 로그인이 필요합니다. 로그아웃한 뒤 다시 로그인해 주세요.', 401)
  }
  try {
    return await (isPublic ? PUBLIC : ADMIN)[body.action](body)
  } catch (e) {
    console.error('[passkey]', e)
    return fail('처리하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', 500)
  }
}
