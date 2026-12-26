import { cleanPost } from './decodeEntities'
import { firebaseEnabled, getDb } from './firebase'
import { sortRows } from './travel'

export const LIBRARY_COLLECTION = 'library_posts'

// 어드민 전용: 임시저장 글까지 전부 불러옵니다.
export async function getAllLibraryPostsForAdmin() {
  if (!firebaseEnabled) return []
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(getDb(), LIBRARY_COLLECTION))
  const rows = snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() }))
  rows.sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))
  return rows
}

export async function getLibraryPosts() {
  if (!firebaseEnabled) return []
  try {
    const { collection, getDocs, query, where } = await import('firebase/firestore')
    const snap = await getDocs(query(collection(getDb(), LIBRARY_COLLECTION), where('status', '==', 'published')))
    return sortRows(snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() })))
  } catch (e) {
    console.error('[library] Firestore 읽기 실패:', e?.message)
    return []
  }
}
