import { cleanPost } from './decodeEntities'
import { firebaseEnabled, getDb } from './firebase'

// 개별 주소(/interview/글ID, /travel/글ID)에서 글 한 편을 읽습니다.
// 글이 없거나 비공개면 null, 읽기에 실패하면 '없는 글'로 잘못 안내하지 않도록 오류를 그대로 던집니다.
export async function getPublishedPost(collectionName, id) {
  if (!firebaseEnabled || !/^[A-Za-z0-9-]+$/.test(id || '')) return null
  const { doc, getDoc } = await import('firebase/firestore')
  const snap = await getDoc(doc(getDb(), collectionName, id))
  if (!snap.exists()) return null
  const post = cleanPost({ id: snap.id, ...snap.data() })
  return post.status === 'draft' ? null : post
}
