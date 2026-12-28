import { cleanPost } from './decodeEntities'
import { firebaseEnabled, getDb } from './firebase'
import { sortRows } from './travel'

export const LIBRARY_COLLECTION = 'library_posts'

export async function getAllLibraryPostsForAdmin() {
  if (!firebaseEnabled) return []
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(getDb(), LIBRARY_COLLECTION))
  const rows = snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() }))
  rows.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')))
  return rows
}

export async function getLibraryPosts() {
  if (!firebaseEnabled) return []
  try {
    const { collection, getDocs, query, where } = await import('firebase/firestore')
    const snap = await getDocs(query(collection(getDb(), LIBRARY_COLLECTION), where('status', '==', 'published')))
    return sortRows(snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() })))
  } catch (e) {
    console.error('[library] Firestore 읽기 실패', e)
    return []
  }
}

export async function getLibraryPost(id) {
  if (!firebaseEnabled || !id) return null
  try {
    const { doc, getDoc } = await import('firebase/firestore')
    const snap = await getDoc(doc(getDb(), LIBRARY_COLLECTION, id))
    if (!snap.exists()) return null
    const post = cleanPost({ id: snap.id, ...snap.data() })
    return post.status === 'published' ? post : null
  } catch (e) {
    console.error('[library] Firestore 읽기 실패', e)
    return null
  }
}

export async function createLibraryPost({ title, body, summary, thumbnail, date, url, fileUrl, fileName, fileSize, status = 'published' }) {
  if (!firebaseEnabled) throw new Error('Firebase가 설정되지 않았습니다.')
  const cleanBody = (body || '').trim()
  const cleanUrl = (url || '').trim()
  if (!title?.trim()) throw new Error('제목을 입력해 주세요.')
  if (!cleanBody && !cleanUrl && !fileUrl) throw new Error('본문을 입력하거나 파일을 첨부해 주세요.')
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  const ref = await addDoc(collection(getDb(), LIBRARY_COLLECTION), {
    title: title.trim(),
    body: cleanBody,
    summary: (summary || '').trim() || cleanBody.replace(/\s+/g, ' ').slice(0, 140),
    thumbnail: (thumbnail || '').trim(),
    published_at: date || new Date().toISOString().slice(0, 10),
    naver_url: cleanUrl,
    file_url: (fileUrl || '').trim(),
    file_name: (fileName || '').trim(),
    file_size: Number(fileSize) || 0,
    display_order: 999,
    is_featured: false,
    status,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  })
  return ref.id
}

export async function deleteLibraryPost(id) {
  const { deleteDoc, doc } = await import('firebase/firestore')
  await deleteDoc(doc(getDb(), LIBRARY_COLLECTION, id))
}
