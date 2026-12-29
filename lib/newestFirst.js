import { FIREBASE_PROJECT_ID } from './firebase'

// 예전 글에는 등록 시각(created_at)이 저장되어 있지 않아, Firestore가 문서마다 기록해 둔 생성 시각을 읽습니다.
// 웹 SDK는 이 값을 알려 주지 않으므로 REST 주소를 씁니다. 바뀌지 않는 값이라 한 시간 동안 기억합니다.
async function readCreateTimes(collectionName) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}?pageSize=300&mask.fieldPaths=created_at`
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { documents = [] } = await res.json()
    return new Map(documents.map((d) => [d.name.split('/').pop(), Date.parse(d.createTime)]))
  } catch (e) {
    console.error('[newestFirst] 생성 시각을 읽지 못해 게시일로 정렬:', collectionName, e?.message)
    return new Map()
  }
}

// 홈페이지에 가장 나중에 등록한 글이 맨 앞에 오도록 정렬합니다. 등록 시각을 알 수 없으면 게시일(한국 날짜)을 씁니다.
export async function newestFirst(rows, collectionName) {
  const createTimes = collectionName && rows.some((p) => !p.created_at) ? await readCreateTimes(collectionName) : new Map()
  const time = (p) => p.created_at?.toMillis?.() ?? createTimes.get(p.id) ?? (Date.parse(`${p.published_at}T00:00:00+09:00`) || 0)
  return rows
    .map((p) => [time(p), p])
    .sort((a, b) => b[0] - a[0])
    .map(([, p]) => p)
}
