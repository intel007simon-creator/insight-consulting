import { revalidatePath } from 'next/cache'
import { isAdminRequest } from '@/lib/adminRequest'
import { deleteShort, listShorts, saveShort } from '@/lib/shorts'
import { parseShort } from '@/lib/shortsLink'

export const runtime = 'nodejs'

const refresh = (id) => { revalidatePath('/shorts'); revalidatePath(`/shorts/${id}`) }
const fail = (error, status) => Response.json({ error }, { status })

// 관리자만 부를 수 있고, 오류는 어드민 화면에 그대로 보여 줄 문장으로 돌려줍니다.
const adminOnly = (handler) => async (request) => {
  if (!(await isAdminRequest(request))) return fail('관리자 로그인이 필요합니다. 로그아웃한 뒤 다시 로그인해 주세요.', 401)
  try {
    return await handler(request)
  } catch (e) {
    console.error('[shorts]', e)
    return fail(e.message || '처리하지 못했습니다.', 500)
  }
}

export const GET = adminOnly(async () => Response.json({ shorts: await listShorts() }))

export const POST = adminOnly(async (request) => {
  const { url, title } = await request.json().catch(() => ({}))
  const link = parseShort(url)
  if (!link) return fail('영상 주소가 아닙니다. 유튜브, 인스타그램, 페이스북, 네이버 클립에서 영상 하나의 주소를 복사해 붙여넣어 주세요.', 400)
  const saved = await saveShort(link, String(title || '').trim().slice(0, 200))
  refresh(saved.id)
  return Response.json(saved)
})

export const DELETE = adminOnly(async (request) => {
  const { id } = await request.json().catch(() => ({}))
  if (!/^[0-9a-f]{20}$/.test(id || '')) return fail('쇼츠를 찾을 수 없습니다.', 400)
  await deleteShort(id)
  refresh(id)
  return Response.json({ ok: true })
})
