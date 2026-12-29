import { SAMPLE_TRAVEL_POSTS } from './sampleTravel'
import { cleanPost } from './decodeEntities'
import { firebaseEnabled, getDb } from './firebase'
import { newestFirst } from './newestFirst'
import { getPublishedPost } from './publishedPost'

const COLLECTION = 'travel_posts'

async function allTravelPosts() {
  if (firebaseEnabled) {
    try {
      const db = getDb()
      const { collection, getDocs, query, where } = await import('firebase/firestore')
      const q = query(collection(db, COLLECTION), where('status', '==', 'published'))
      const snap = await getDocs(q)
      const rows = snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() }))
      if (rows.length) return rows
    } catch (e) {
      console.error('[travel] Firestore 읽기 실패, 샘플데이터로 대체:', e?.message)
    }
  }
  return SAMPLE_TRAVEL_POSTS
}

export async function getTravelPosts({ limit } = {}) {
  const rows = await newestFirst(await allTravelPosts(), COLLECTION)
  return typeof limit === 'number' ? rows.slice(0, limit) : rows
}

export async function getTravelPost(id) {
  return SAMPLE_TRAVEL_POSTS.find((p) => p.id === id) || getPublishedPost(COLLECTION, id)
}

// 어드민 전용: 글 관리 목록은 공개 여부와 상관없이 전부 불러옵니다.
export async function getAllTravelPostsForAdmin() {
  if (!firebaseEnabled) return SAMPLE_TRAVEL_POSTS
  const db = getDb()
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(db, COLLECTION))
  const rows = snap.docs.map((d) => cleanPost({ id: d.id, ...d.data() }))
  return newestFirst(rows, COLLECTION)
}

export const TRAVEL_COLLECTION = COLLECTION
