// 자료실 PDF 첨부에 화면(어드민)과 서버(/api/admin/library-file)가 함께 쓰는 규칙.
export const PDF_MAX_MB = 50
export const PDF_MAX_BYTES = PDF_MAX_MB * 1024 * 1024
// Vercel Blob 무료 저장 용량(1GB)
export const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024
export const PDF_FOLDER = 'library/'
// PDF 첫 페이지로 자동으로 만든 썸네일
export const THUMB_FOLDER = 'library/thumbs/'
export const THUMB_MAX_BYTES = 2 * 1024 * 1024
// 글의 대표 이미지로 직접 올린 사진
export const IMAGE_FOLDER = 'images/'
export const IMAGE_MAX_MB = 8
export const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

// 홈페이지에 직접 올린 파일(Vercel Blob)인지 확인. 구글 드라이브 같은 외부 링크는 false.
export function isUploadedFile(url) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com') && u.pathname.startsWith('/' + PDF_FOLDER)
  } catch {
    return false
  }
}

export function isAutoThumb(url) {
  return isUploadedFile(url) && new URL(url).pathname.startsWith('/' + THUMB_FOLDER)
}

export function formatFileSize(bytes) {
  const n = Number(bytes)
  if (!n) return ''
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))}KB`
  return `${(n / 1024 / 1024).toFixed(1)}MB`
}

// 맥에서 고른 한글 파일명은 자모가 풀려 있어(NFD) 합쳐 주고, 주소에 쓸 수 없는 글자는 바꿉니다.
export function safePdfName(name) {
  const base = String(name || '').normalize('NFC').replace(/\.pdf$/i, '').replace(/[\\/?#%:*"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim()
  return `${base.slice(0, 100) || '자료'}.pdf`
}

export async function checkPdf(file) {
  if (file.size > PDF_MAX_BYTES) return `PDF는 ${PDF_MAX_MB}MB까지 올릴 수 있습니다. 고르신 파일은 ${formatFileSize(file.size)}입니다.`
  const head = await file.slice(0, 1024).text()
  if (!head.includes('%PDF-')) return 'PDF 파일이 아닙니다. PDF로 저장한 파일을 골라 주세요.'
  return ''
}
