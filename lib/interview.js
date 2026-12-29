import { getAdminDb } from './firebaseAdmin'
import { newestFirst } from './newestFirst'
import { getPublishedPost } from './publishedPost'

export const getInterviewPost = (id) => getPublishedPost('interview_posts', id)

export async function getInterviewPosts() {
  try {
    const db = getAdminDb()
    if (!db) return []
    const snap = await db.collection('interview_posts').get()
    const rows = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((p) => p.status !== 'draft')
    return await newestFirst(rows, 'interview_posts')
  } catch (e) {
    console.error('getInterviewPosts failed', e)
    return []
  }
}
