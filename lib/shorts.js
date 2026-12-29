// 쇼츠 모음 읽기·쓰기. 서버에서만 씁니다.
import { createHash } from 'node:crypto'
import { getAdminDb } from './firebaseAdmin'
import { readLinkPreview } from './linkPreview'
import { newestFirst } from './newestFirst'
import { parseShort } from './shortsLink'

const SHORTS_COLLECTION = 'shorts_posts'

function shortsCollection() {
  const db = getAdminDb()
  if (!db) throw new Error('서버에 FIREBASE_SERVICE_ACCOUNT_KEY가 설정되지 않았습니다.')
  return db.collection(SHORTS_COLLECTION)
}

export async function listShorts() {
  const snap = await shortsCollection().get()
  const rows = await newestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data() })), SHORTS_COLLECTION)
  return rows.map(({ id, title, url, thumbnail }) => ({ id, title, url, thumbnail }))
}

// 휴대폰에서 '공유'로 복사한 인스타그램·페이스북 짧은 주소를 홈페이지 안에서 재생할 수 있는 원래 주소로 바꿔 봅니다.
async function resolveShareLink(link) {
  if (link.embed || link.platform === 'naver') return link
  try {
    const res = await fetch(link.url, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    const found = parseShort(res.url)
    return found?.embed && found.platform === link.platform ? found : link
  } catch {
    return link
  }
}

export async function getShort(id) {
  if (!/^[0-9a-f]{20}$/.test(id || '')) return null
  const short = (await shortsCollection().doc(id).get()).data()
  return short ? { id, title: short.title, url: short.url, thumbnail: short.thumbnail } : null
}

// 지워졌거나 비공개인 유튜브 영상은 여기서 걸러집니다.
async function readYoutubeTitle(url) {
  let res
  try {
    res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, {
      cache: 'no-store', signal: AbortSignal.timeout(8000),
    })
  } catch {
    return '' // 유튜브에 연결하지 못하면 직접 쓴 제목으로 등록할 수 있게 합니다.
  }
  if ([400, 401, 403, 404].includes(res.status)) {
    throw new Error('유튜브에서 볼 수 없는 영상입니다. 주소가 맞는지, 공개로 올렸는지 확인해 주세요.')
  }
  if (!res.ok) return ''
  return (await res.json().catch(() => ({}))).title || ''
}

// 쇼츠는 세로 이미지가 따로 있습니다. 없으면 어느 영상에나 있는 가로 이미지를 씁니다.
async function readYoutubeThumbnail(id) {
  const portrait = `https://i.ytimg.com/vi/${id}/oardefault.jpg`
  try {
    const res = await fetch(portrait, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (res.ok) return portrait
  } catch { /* 아래 기본 이미지 사용 */ }
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
}

// 인스타그램과 페이스북은 로그인 없이는 이미지를 알려 주지 않아 비워 둡니다. 이때 카드에는 서비스 이름이 나옵니다.
async function readThumbnail(link) {
  if (link.platform === 'youtube') return readYoutubeThumbnail(link.id)
  if (link.platform !== 'naver') return ''
  try {
    const { thumbnail } = await readLinkPreview(link.url, 8000)
    return /^https:\/\//.test(thumbnail) ? thumbnail : ''
  } catch (e) {
    console.error('[shorts] 대표 이미지 읽기 실패', link.url, e?.message)
    return ''
  }
}

// 문서 ID를 주소에서 만들어 같은 영상이 두 번 등록되지 않습니다. 이미 있으면 제목만 바꾸고 순서는 그대로 둡니다.
export async function saveShort(given, typedTitle) {
  const link = await resolveShareLink(given)
  const id = createHash('sha256').update(link.url).digest('hex').slice(0, 20)
  const ref = shortsCollection().doc(id)
  const before = (await ref.get()).data()
  const isYoutube = link.platform === 'youtube'
  const title = typedTitle || (isYoutube ? await readYoutubeTitle(link.url) : '')
  if (!title) throw new Error(isYoutube ? '유튜브에서 제목을 읽지 못했습니다. 제목을 직접 입력해 주세요.' : '제목을 입력해 주세요.')
  if (typedTitle && isYoutube && !before) await readYoutubeTitle(link.url) // 볼 수 없는 영상이면 여기서 멈춥니다.
  const thumbnail = before?.thumbnail || await readThumbnail(link)
  await ref.set({ title, url: link.url, thumbnail, created_at: before?.created_at ?? new Date() })
  return { id, title, updated: Boolean(before) }
}

export async function deleteShort(id) {
  await shortsCollection().doc(id).delete()
}
