import { cleanPost } from './decodeEntities'
import { firebaseEnabled, getDb } from './firebase'
import { sortRows } from './travel'

export const LIBRARY_COLLECTION = 'library_posts'

export async function getAllLibraryPostsForAdmin() {
  if (!firebaseEnabled) return []
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(getDb(), LIBRARY_COLLECTION))
  const rows = snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() }))
  rows.sort((a, b) => new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0))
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

export async function createLibraryPost({ title, body, excerpt, category, tags, date, url, fileUrl, fileName, status = 'published' }) {
  if (!firebaseEnabled) throw new Error('Firebase가 설정되지 않았습니다.')
  const cleanBody = (body || '').trim()
  const cleanUrl = (url || '').trim()
  if (!title?.trim()) throw new Error('제목을 입력해 주세요.')
  if (!cleanBody && !cleanUrl) throw new Error('본문을 입력해 주세요. (외부 링크만 등록하는 경우 링크를 입력하세요.)')
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  const ref = await addDoc(collection(getDb(), LIBRARY_COLLECTION), {
    title: title.trim(),
    body: cleanBody,
    excerpt: (excerpt || '').trim() || cleanBody.replace(/\s+/g, ' ').slice(0, 140),
    category: category || '자료실',
    tags: tags || [],
    published_at: date ? new Date(date).toISOString() : new Date().toISOString(),
    url: cleanUrl,
    fileUrl: (fileUrl || '').trim(),
    fileName: (fileName || '').trim(),
    source: cleanBody ? 'admin' : 'naver-blog',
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
