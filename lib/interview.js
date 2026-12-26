import { getAdminDb } from './firebaseAdmin'

export async function getInterviewPosts() {
  try {
    const db = getAdminDb()
    if (!db) return []
    const snap = await db.collection('interview_posts').get()
    return snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((p) => p.status !== 'draft')
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  } catch (e) {
    console.error('getInterviewPosts failed', e)
    return []
  }
}
