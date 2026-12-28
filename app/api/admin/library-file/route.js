import { NextResponse } from 'next/server'
import { del, list } from '@vercel/blob'
import { handleUpload } from '@vercel/blob/client'
import { ADMIN_UID, getAdminAuth } from '@/lib/firebaseAdmin'
import { IMAGE_FOLDER, IMAGE_MAX_MB, IMAGE_TYPES, isUploadedFile, PDF_FOLDER, PDF_MAX_BYTES, THUMB_FOLDER, THUMB_MAX_BYTES } from '@/lib/libraryFile'

export const runtime = 'nodejs'

// 자료실 PDF 올리기/지우기/사용량. 파일은 브라우저에서 Vercel Blob으로 바로 가고(서버 요청 4.5MB 제한을 피함),
// 여기서는 관리자인지 확인한 뒤 PDF나 썸네일 한 건만 올릴 수 있는 임시 토큰을 내줍니다.
async function denied(request) {
  const adminAuth = getAdminAuth()
  if (!adminAuth) return fail('서버에 FIREBASE_SERVICE_ACCOUNT_KEY가 설정되지 않았습니다.', 500)
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return fail('파일 저장소가 아직 연결되지 않았습니다. Vercel의 Storage에서 Blob을 연결해 주세요.', 500)
  }
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '')
  try {
    const user = await adminAuth.verifyIdToken(token)
    if (user.uid === ADMIN_UID) return null
  } catch {}
  return fail('관리자 로그인이 필요합니다. 로그아웃한 뒤 다시 로그인해 주세요.', 401)
}

function fail(error, status) {
  return NextResponse.json({ error }, { status })
}

// 저장소 사용량. Vercel은 저장소 전체 합계를 주지 않아서 파일 목록의 크기를 더합니다.
export async function GET(request) {
  const no = await denied(request)
  if (no) return no
  try {
    let bytes = 0
    let count = 0
    let cursor
    do {
      const page = await list({ cursor, limit: 1000 })
      for (const b of page.blobs) { bytes += b.size; if (/\.pdf$/i.test(b.pathname)) count += 1 }
      cursor = page.hasMore ? page.cursor : undefined
    } while (cursor)
    return NextResponse.json({ bytes, count })
  } catch (e) {
    return fail('저장소 사용량을 읽지 못했습니다: ' + (e.message || String(e)), 500)
  }
}

export async function POST(request) {
  const no = await denied(request)
  if (no) return no
  try {
    const result = await handleUpload({
      body: await request.json(),
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (pathname.startsWith(THUMB_FOLDER) && /\.jpg$/.test(pathname)) {
          return { allowedContentTypes: ['image/jpeg'], maximumSizeInBytes: THUMB_MAX_BYTES, addRandomSuffix: true }
        }
        if (pathname.startsWith(IMAGE_FOLDER)) {
          return { allowedContentTypes: Object.keys(IMAGE_TYPES), maximumSizeInBytes: IMAGE_MAX_MB * 1024 * 1024, addRandomSuffix: true }
        }
        if (!pathname.startsWith(PDF_FOLDER) || !/\.pdf$/i.test(pathname)) throw new Error('PDF 파일만 올릴 수 있습니다.')
        return { allowedContentTypes: ['application/pdf'], maximumSizeInBytes: PDF_MAX_BYTES, addRandomSuffix: true }
      },
    })
    return NextResponse.json(result)
  } catch (e) {
    return fail(e.message || '업로드를 준비하지 못했습니다.', 400)
  }
}

export async function DELETE(request) {
  const no = await denied(request)
  if (no) return no
  const { url } = await request.json().catch(() => ({}))
  if (!isUploadedFile(url)) return fail('홈페이지에 올린 파일이 아닙니다.', 400)
  try {
    await del(url)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return fail(e.message || '파일을 지우지 못했습니다.', 500)
  }
}
