'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ADMIN_UID } from '@/lib/adminUid'
import PasskeySettings from '@/components/PasskeySettings'
import ShortsAdmin from '@/components/ShortsAdmin'
import StorageUsage from '@/components/StorageUsage'
import { getDb, getAuthClient } from '@/lib/firebase'
import { ALL_CATEGORIES } from '@/lib/categories'
import { SITE } from '@/lib/site'
import { proxiedImageUrl } from '@/lib/imageProxy'
import { getAllTravelPostsForAdmin, TRAVEL_COLLECTION } from '@/lib/travel'
import { getAllLibraryPostsForAdmin, LIBRARY_COLLECTION } from '@/lib/library'
import { hasPasskeyHere, loginWithPasskey, passkeySupported, prepareLogin } from '@/lib/passkeyClient'
import { newestFirst } from '@/lib/newestFirst'
import { isVideoLink } from '@/lib/shortsLink'
import { checkPdf, formatFileSize, IMAGE_FOLDER, IMAGE_MAX_MB, IMAGE_TYPES, isAutoThumb, isUploadedFile, PDF_FOLDER, PDF_MAX_MB, safePdfName, THUMB_FOLDER } from '@/lib/libraryFile'

// 홈페이지의 미래살롱(lib/data.js)이 읽는 컬렉션
const SALON_COLLECTION = 'posts'
const TYPES = [
  { id: 'salon', label: '미래살롱', collection: SALON_COLLECTION },
  { id: 'interview', label: '인터뷰', collection: 'interview_posts' },
  { id: 'library', label: '자료실', collection: LIBRARY_COLLECTION },
  { id: 'travel', label: '양성길의세계여행', collection: TRAVEL_COLLECTION },
]
// 쇼츠는 제목과 영상 주소만 받으므로 아래 글 양식 대신 전용 화면(ShortsAdmin)을 씁니다.
const SHORTS_TAB = { id: 'shorts', label: '쇼츠 모음' }
// 자주 쓰는 미래살롱이 맨 앞, 세계여행이 맨 뒤입니다.
const FORM_TABS = [...TYPES.slice(0, -1), SHORTS_TAB, TYPES.at(-1)]
const EMPTY_FORM = {
  title: '', body: '', content: '', naver_url: '', summary: '', category: '', thumbnail: '',
  published_at: '', display_order: 100, is_featured: false, status: 'published',
  file_url: '', file_name: '', file_size: 0,
}
const LOGIN_ERRORS = {
  'auth/popup-closed-by-user': '', // 사용자가 창을 닫은 것이라 오류로 보여 주지 않습니다.
  'auth/cancelled-popup-request': '',
  'auth/popup-blocked': '브라우저가 구글 로그인 창을 막았습니다. 팝업을 허용한 뒤 다시 눌러 주세요.',
  'auth/unauthorized-domain': 'Firebase의 승인된 도메인에 이 홈페이지 주소가 없습니다.',
  'auth/operation-not-allowed': 'Firebase에서 Google 로그인이 아직 켜져 있지 않습니다.',
}
const LIBRARY_FILE_API = '/api/admin/library-file'

async function adminHeaders() {
  const token = await getAuthClient().currentUser.getIdToken()
  return { Authorization: `Bearer ${token}` }
}

async function loadStorageUsage() {
  const res = await fetch(LIBRARY_FILE_API, { headers: await adminHeaders() })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '저장소 사용량을 읽지 못했습니다.')
  return data
}

async function uploadBlob(pathname, file, contentType, onProgress) {
  const headers = await adminHeaders()
  // SDK의 upload()는 서버가 알려 준 실패 이유를 버리므로, 토큰을 직접 받아 이유를 화면에 보여 줍니다.
  const check = await fetch(LIBRARY_FILE_API, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'blob.generate-client-token', payload: { pathname, multipart: false, clientPayload: null } }),
  })
  const data = await check.json().catch(() => ({}))
  if (!check.ok) throw new Error(data.error || '업로드를 준비하지 못했습니다.')
  const { put } = await import('@vercel/blob/client')
  const blob = await put(pathname, file, {
    access: 'public', token: data.clientToken, contentType,
    onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
  })
  return blob.url
}

// 저장 공간이 차지 않도록 더 이상 쓰지 않는 PDF와 썸네일을 지웁니다. 실패해도 글 저장·삭제에는 영향이 없습니다.
async function deleteUploaded(url) {
  if (!isUploadedFile(url)) return
  try {
    const headers = await adminHeaders()
    await fetch(LIBRARY_FILE_API, {
      method: 'DELETE',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
  } catch (e) { console.error('[library] 파일 삭제 실패', e) }
}

// 네이버 블로그 글의 제목·요약·대표 이미지(따로 정하지 않았으면 첫 이미지)를 읽어 옵니다.
async function readNaverPost(url) {
  const res = await fetch('/api/link-preview?url=' + encodeURIComponent(url.trim()))
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '가져오지 못했습니다.')
  return data
}

function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// 미래살롱 글 주소(/futuresalon/분류/슬러그)에 쓰는 이름
function slugify(s) {
  return s.trim().toLowerCase().replace(/[^a-z0-9가-힣\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80)
}

async function loadSalon() {
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(getDb(), SALON_COLLECTION))
  return newestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data() })), SALON_COLLECTION)
}

async function loadInterview() {
  const { collection, getDocs } = await import('firebase/firestore')
  const snap = await getDocs(collection(getDb(), 'interview_posts'))
  return newestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data() })), 'interview_posts')
}

export default function AdminPage() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  // 누르는 순간 바로 창을 열어야 Safari가 팝업을 막지 않으므로, 로그인 코드를 미리 불러 둡니다.
  const [authSdk, setAuthSdk] = useState(null)
  const [loginError, setLoginError] = useState('')
  const [type, setType] = useState('salon')
  const [form, setForm] = useState({ ...EMPTY_FORM, published_at: todayStr() })
  const [posts, setPosts] = useState([])
  const [salonPosts, setSalonPosts] = useState([])
  const [interviewPosts, setInterviewPosts] = useState([])
  const [libraryPosts, setLibraryPosts] = useState([])
  const [shortsDraft, setShortsDraft] = useState(null)
  const [listTab, setListTab] = useState('salon')
  const [editingId, setEditingId] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [pdf, setPdf] = useState(null)
  const [progress, setProgress] = useState(null)
  const [thumbMsg, setThumbMsg] = useState('')

  const autoTried = useRef(false)

  useEffect(() => {
    let unsub = () => {}
    ;(async () => {
      const sdk = await import('firebase/auth')
      setAuthSdk(sdk)
      // 구글 로그인만 된 상태는 아직 관리자가 아닙니다. 서버 확인을 거친 관리자 계정만 화면을 엽니다.
      unsub = sdk.onAuthStateChanged(getAuthClient(), (u) => {
        const admin = u?.uid === ADMIN_UID
        if (admin) autoTried.current = true // 로그아웃하자마자 얼굴 인식이 다시 뜨지 않게 합니다.
        setUser(admin ? u : null); setChecking(false)
      })
    })()
    return () => unsub()
  }, [])

  useEffect(() => { if (user) reloadAll() }, [user])

  // PDF가 있는데 대표 이미지가 없는 자료는 첫 페이지로 썸네일을 만들어 넣습니다. 새 글과 예전 글 모두 여기서 처리합니다.
  const thumbTried = useRef(new Set())
  useEffect(() => {
    if (!user) return
    const todo = libraryPosts.filter((p) => isUploadedFile(p.file_url) && !p.thumbnail && !thumbTried.current.has(p.file_url))
    if (!todo.length) return
    todo.forEach((p) => thumbTried.current.add(p.file_url))
    makeThumbs(todo)
  }, [user, libraryPosts])

  // 네이버 글 주소는 있는데 대표 이미지가 없는 글은 블로그 글의 이미지를 자동으로 넣습니다. 이미 등록된 글도 여기서 채웁니다.
  const naverTried = useRef(new Set())
  useEffect(() => {
    if (!user) return
    const groups = [
      [TRAVEL_COLLECTION, posts, setPosts],
      [SALON_COLLECTION, salonPosts, setSalonPosts],
      ['interview_posts', interviewPosts, setInterviewPosts],
    ]
    for (const [collectionName, rows, setRows] of groups) {
      for (const p of rows) {
        const key = `${p.id} ${p.naver_url}`
        if (!p.naver_url || p.thumbnail || naverTried.current.has(key)) continue
        naverTried.current.add(key)
        fillNaverThumb(collectionName, p, setRows)
      }
    }
  }, [user, posts, salonPosts, interviewPosts])

  async function fillNaverThumb(collectionName, post, setRows) {
    try {
      const { thumbnail } = await readNaverPost(post.naver_url)
      if (!thumbnail) return
      const { doc, updateDoc } = await import('firebase/firestore')
      await updateDoc(doc(getDb(), collectionName, post.id), { thumbnail })
      setRows((rows) => rows.map((r) => (r.id === post.id ? { ...r, thumbnail } : r)))
    } catch (e) { console.error('[naver] 대표 이미지 자동 넣기 실패', post.id, e) }
  }

  async function makeThumbs(todo) {
    setThumbMsg('PDF 첫 페이지로 썸네일을 만드는 중입니다. 잠시 이 화면을 열어 두세요.')
    let failed = 0
    for (const p of todo) {
      let url = ''
      try {
        const { renderPdfThumb } = await import('@/lib/pdfThumb')
        const { doc, updateDoc } = await import('firebase/firestore')
        const image = await renderPdfThumb(p.file_url)
        url = await uploadBlob(`${THUMB_FOLDER}${p.id}.jpg`, image, 'image/jpeg')
        await updateDoc(doc(getDb(), LIBRARY_COLLECTION, p.id), { thumbnail: url })
        thumbTried.current.delete(p.file_url)
        setLibraryPosts((rows) => rows.map((r) => (r.id === p.id ? { ...r, thumbnail: url } : r)))
      } catch (e) {
        failed += 1
        console.error('[library] 썸네일 만들기 실패', p.id, e)
        if (url) await deleteUploaded(url)
      }
    }
    setThumbMsg(failed ? `썸네일 ${failed}개를 만들지 못했습니다. 새로고침하면 다시 시도합니다.` : '썸네일을 만들었습니다.')
  }

  async function reloadAll() {
    try {
      const [t, s, i, l] = await Promise.all([getAllTravelPostsForAdmin(), loadSalon(), loadInterview(), getAllLibraryPostsForAdmin()])
      setPosts(t); setSalonPosts(s); setInterviewPosts(i); setLibraryPosts(l)
    } catch (e) { setMsg('목록을 불러오지 못했습니다: ' + (e.code || e.message)) }
  }

  async function passkeyLogin(sdk, { quiet = false } = {}) {
    setLoginError(''); setBusy(true)
    try {
      const token = await loginWithPasskey()
      if (token) await sdk.signInWithCustomToken(getAuthClient(), token)
      else if (!quiet) setLoginError('얼굴 인식이 끝나지 않았습니다. 아직 등록하지 않으셨다면 아래 방법으로 먼저 로그인해 주세요.')
    } catch (err) {
      // 화면을 열자마자 저절로 시도한 것이면 조용히 버튼만 보여 줍니다.
      if (!quiet) setLoginError(err.message || '얼굴 인식으로 로그인하지 못했습니다.')
    }
    setBusy(false)
  }

  // 로그인 화면이 열리면 얼굴 인식을 준비하고, 이 기기에서 써 본 적이 있으면 바로 띄웁니다.
  useEffect(() => {
    if (checking || user || !passkeySupported()) return
    prepareLogin().catch(() => {})
    if (autoTried.current || !hasPasskeyHere()) return
    autoTried.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 로그인 진행 상태를 버튼에 보여 줍니다.
    passkeyLogin(authSdk, { quiet: true })
  }, [checking, user, authSdk])

  async function login() {
    setLoginError(''); setBusy(true)
    const auth = getAuthClient()
    try {
      const { GoogleAuthProvider, signInWithCustomToken, signInWithPopup } = authSdk
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const { user: googleUser } = await signInWithPopup(auth, provider)
      // 등록된 관리자 지메일인지는 서버가 Vercel 환경변수(ADMIN_EMAILS)와 대조합니다.
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: await googleUser.getIdToken() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || '로그인에 실패했습니다.')
      await signInWithCustomToken(auth, data.token)
    } catch (err) {
      if (auth.currentUser) await authSdk.signOut(auth)
      setLoginError(LOGIN_ERRORS[err.code] ?? (err.message || '로그인에 실패했습니다.'))
    }
    setBusy(false)
  }

  async function logout() {
    const { signOut } = await import('firebase/auth')
    await signOut(getAuthClient())
  }

  function chooseType(next) {
    setType(next); setListTab(next); setEditingId(null); setPdf(null); setShortsDraft(null)
    setForm({ ...EMPTY_FORM, published_at: todayStr() }); setMsg('')
  }

  // 세계여행·미래살롱·인터뷰에 영상 주소를 넣으면 쇼츠 모음으로 옮겨 줍니다. 자료실의 외부 링크는 영상이어도 됩니다.
  function moveToShorts(url) {
    if (type === 'library' || !isVideoLink(url)) return false
    const { title } = form
    chooseType(SHORTS_TAB.id)
    setShortsDraft({ title, url: url.trim() })
    return true
  }

  function onPasteUrl(e) {
    if (moveToShorts(e.clipboardData.getData('text'))) e.preventDefault()
  }

  function onChange(e) {
    const { name, value, type: inputType, checked } = e.target
    setForm((f) => ({ ...f, [name]: inputType === 'checkbox' ? checked : value }))
  }

  async function fetchFromNaver() {
    if (moveToShorts(form.naver_url)) return
    if (!form.naver_url.trim()) { setMsg('먼저 네이버 블로그 글 주소를 입력해 주세요.'); return }
    setFetching(true); setMsg('')
    try {
      const data = await readNaverPost(form.naver_url)
      setForm((f) => ({
        ...f,
        title: data.title || f.title,
        summary: data.summary || f.summary,
        thumbnail: data.thumbnail || f.thumbnail,
      }))
      setMsg('네이버 블로그에서 제목·요약·대표 이미지를 가져왔습니다. 확인 후 등록해 주세요.')
    } catch (err) { setMsg('가져오기 실패: ' + err.message + ' 직접 입력해 주세요.') }
    setFetching(false)
  }

  async function onThumbFile(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = '' // 같은 파일을 다시 골라도 동작하도록 초기화
    if (!file) return
    const ext = IMAGE_TYPES[file.type]
    if (!ext) { setMsg('이미지 업로드 실패: JPG·PNG·WebP·GIF 파일만 올릴 수 있습니다.'); return }
    if (file.size > IMAGE_MAX_MB * 1024 * 1024) { setMsg(`이미지 업로드 실패: ${IMAGE_MAX_MB}MB까지 올릴 수 있습니다.`); return }
    setUploading(true); setMsg('')
    try {
      const url = await uploadBlob(`${IMAGE_FOLDER}${Date.now()}.${ext}`, file, file.type)
      setForm((f) => ({ ...f, thumbnail: url }))
      setMsg('이미지를 올렸습니다. 아래 저장 버튼을 눌러야 글에 반영됩니다.')
    } catch (err) { setMsg('이미지 업로드 실패: ' + (err.code || err.message)) }
    setUploading(false)
  }

  async function onPdfFile(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = '' // 같은 파일을 다시 골라도 동작하도록 초기화
    if (!file) return
    const problem = await checkPdf(file)
    if (problem) { setMsg('PDF 선택 실패: ' + problem); return }
    setPdf(file); setMsg('')
    setForm((f) => ({ ...f, title: f.title || safePdfName(file.name).replace(/\.pdf$/, '') }))
  }

  function removeAttachment() {
    setPdf(null)
    setForm((f) => ({ ...f, file_url: '', file_name: '', file_size: 0 }))
  }

  async function save(e) {
    e.preventDefault()
    if (moveToShorts(form.naver_url)) return
    setBusy(true); setMsg('')
    let uploadedUrl = ''
    try {
      const target = TYPES.find((t) => t.id === type)
      if (type === 'library' && !form.body.trim() && !form.naver_url.trim() && !form.file_url.trim() && !pdf) {
        throw new Error('본문을 입력하거나 PDF를 골라 주세요.')
      }
      let file = { file_url: form.file_url.trim(), file_name: form.file_name.trim(), file_size: form.file_size || 0 }
      if (type === 'library' && pdf) {
        setProgress(0)
        uploadedUrl = await uploadBlob(PDF_FOLDER + safePdfName(pdf.name), pdf, 'application/pdf', setProgress)
        file = { file_url: uploadedUrl, file_name: safePdfName(pdf.name), file_size: pdf.size }
      }
      let thumbnail = form.thumbnail.trim()
      if (!thumbnail && type !== 'library' && form.naver_url.trim()) {
        // 이미지를 못 읽어도 글은 저장합니다.
        thumbnail = await readNaverPost(form.naver_url).then((d) => d.thumbnail || '').catch(() => '')
      }
      const { collection, addDoc, doc, updateDoc, serverTimestamp } = await import('firebase/firestore')
      const common = {
        title: form.title.trim(),
        naver_url: form.naver_url.trim(),
        summary: form.summary.trim() || (type === 'library' ? form.body.trim().replace(/\s+/g, ' ').slice(0, 140) : ''),
        category: form.category,
        thumbnail,
        published_at: form.published_at || todayStr(),
        display_order: Number(form.display_order) || 100,
        is_featured: !!form.is_featured,
        status: form.status,
        updated_at: todayStr(),
      }
      const before = type === 'library' && editingId ? libraryPosts.find((p) => p.id === editingId) : null
      const data = type === 'salon'
        // 링크로 등록한 글은 본문을 비워도 됩니다. 이때는 요약을 본문으로 씁니다.
        ? { ...common, slug: form.slug || slugify(form.title) || `post-${Date.now()}`, content: form.content.trim() || common.summary }
        : type === 'library'
          // PDF가 바뀌면 자동 썸네일을 비워 두고, 저장한 뒤 새 PDF로 다시 만듭니다(makeThumbs).
          ? { ...common, thumbnail: isAutoThumb(common.thumbnail) && file.file_url !== before?.file_url ? '' : common.thumbnail, body: form.body.trim(), ...file }
          : common
      if (editingId) {
        await updateDoc(doc(getDb(), target.collection, editingId), data)
        if (before && before.file_url !== data.file_url) await deleteUploaded(before.file_url)
        if (before && before.thumbnail !== data.thumbnail) await deleteUploaded(before.thumbnail)
        setMsg('수정했습니다.')
      } else {
        const extra = type === 'salon' ? { tags: [], is_home: true, is_pinned: false, views: 0, author: '양성길' } : {}
        await addDoc(collection(getDb(), target.collection), { ...data, ...extra, created_at: serverTimestamp() })
        setMsg(target.label + '에 등록했습니다.')
      }
      uploadedUrl = ''
      setEditingId(null); setPdf(null)
      setForm({ ...EMPTY_FORM, published_at: todayStr() })
      await reloadAll()
    } catch (err) {
      setMsg('저장 실패: ' + (err.code || err.message))
      if (uploadedUrl) await deleteUploaded(uploadedUrl)
    }
    setProgress(null); setBusy(false)
  }

  function startEdit(post, postType) {
    setType(postType); setListTab(postType); setEditingId(post.id); setPdf(null)
    setForm({ ...EMPTY_FORM, ...post, published_at: post.published_at || todayStr() })
    setMsg('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function remove(post, postType) {
    if (!window.confirm(isUploadedFile(post.file_url) ? '이 글과 첨부 PDF를 삭제할까요?' : '이 글을 삭제할까요?')) return
    try {
      const target = TYPES.find((t) => t.id === postType)
      const { doc, deleteDoc } = await import('firebase/firestore')
      await deleteDoc(doc(getDb(), target.collection, post.id))
      if (postType === 'library') { await deleteUploaded(post.file_url); await deleteUploaded(post.thumbnail) }
      setMsg('삭제했습니다.')
      await reloadAll()
    } catch (err) { setMsg('삭제 실패: ' + (err.code || err.message)) }
  }

  if (checking) return <section className="section"><div className="container"><p>확인 중…</p></div></section>

  if (!user) {
    // 아이폰·아이패드에 설치한 앱에서는 구글 로그인 창이 결과를 돌려주지 못해 '로그인 중…'에서 멈춥니다.
    const googleBlocked = window.navigator.standalone === true
    const canPasskey = passkeySupported()
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 440 }}>
          <span className="eyebrow">Admin</span>
          <h1 style={{ margin: '10px 0 8px' }}>관리자 로그인</h1>
          <p className="lead" style={{ marginBottom: 28 }}>
            {canPasskey ? '얼굴이나 지문으로 바로 들어오세요.' : '등록된 지메일로 로그인해 주세요.'}
          </p>
          {loginError ? <p className="form-error" style={{ marginBottom: 16 }}>{loginError}</p> : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {canPasskey ? (
              <button type="button" className="btn btn--primary" onClick={() => passkeyLogin(authSdk)} disabled={busy}>{busy ? '로그인 중…' : '얼굴 인식으로 로그인'}</button>
            ) : null}
            {googleBlocked ? null : (
              <button type="button" className={canPasskey ? 'btn btn--outline' : 'btn btn--primary'} onClick={login} disabled={busy}>Google 계정으로 로그인</button>
            )}
          </div>
          {googleBlocked ? (
            <p style={{ marginTop: 24 }}>
              얼굴 인식을 아직 등록하지 않으셨나요? 설치한 앱 안에서는 구글 로그인이 되지 않습니다.{' '}
              <a href={`x-safari-${SITE.domain}/admin`} style={{ color: 'var(--blue-700)', textDecoration: 'underline' }}>Safari로 관리자 화면을 열어</a>{' '}
              구글로 한 번 로그인하고 ‘얼굴 인식 등록하기’를 누르세요. 링크가 열리지 않으면 Safari 주소창에 {new URL(SITE.domain).host}/admin 을 입력하세요.
            </p>
          ) : canPasskey ? <p style={{ marginTop: 24 }}>처음이시면 구글로 한 번 로그인한 뒤 얼굴 인식을 등록하세요.</p> : null}
        </div>
      </section>
    )
  }

  const isSalon = type === 'salon'
  const isLibrary = type === 'library'
  const isShorts = type === SHORTS_TAB.id
  const listPosts = listTab === 'salon' ? salonPosts : listTab === 'interview' ? interviewPosts : listTab === 'library' ? libraryPosts : posts

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 860 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span className="eyebrow">Admin</span>
            <h1 style={{ margin: '10px 0 0' }}>글 등록</h1>
          </div>
          <button className="btn btn--outline" onClick={logout}>로그아웃</button>
        </div>
        <PasskeySettings getHeaders={adminHeaders} />
        <p className="lead" style={{ margin: '14px 0 26px' }}>
          {isShorts
            ? '제목을 쓰고 영상 주소를 붙여넣으면 끝입니다. 유튜브, 인스타그램, 페이스북, 네이버 클립 주소를 넣을 수 있습니다.'
            : isLibrary
            ? '자료실 글을 제목과 본문으로 직접 써서 게시합니다. PDF는 컴퓨터에서 골라 바로 올릴 수 있습니다.'
            : '네이버 블로그 글 주소를 붙여넣고 ‘네이버에서 가져오기’를 누르면 제목·요약·대표 이미지가 자동으로 채워집니다.'}
        </p>

        <div className="tabs" role="tablist" aria-label="글 종류">
          {FORM_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={type === t.id}
              className={type === t.id ? 'tab is-active' : 'tab'} onClick={() => chooseType(t.id)}>{t.label}</button>
          ))}
        </div>

        {isShorts ? <ShortsAdmin key={shortsDraft?.url} getHeaders={adminHeaders} draft={shortsDraft} /> : <>
        {isLibrary ? <StorageUsage load={loadStorageUsage} refresh={libraryPosts} /> : null}
        {isLibrary && thumbMsg ? <p role="status" className="form-ok" style={{ marginTop: 12 }}>{thumbMsg}</p> : null}

        <form onSubmit={save} className="form" style={{ marginTop: 22 }}>
          <label>{isLibrary ? '외부 링크 (선택)' : '네이버 블로그 글 주소' + (isSalon ? ' (선택)' : '')}
            <input name="naver_url" value={form.naver_url} onChange={onChange} onPaste={onPasteUrl} placeholder="https://blog.naver.com/..." required={!isSalon && !isLibrary} />
          </label>
          {!isLibrary ? (
            <button type="button" className="btn btn--outline" onClick={fetchFromNaver} disabled={fetching} style={{ justifySelf: 'start' }}>
              {fetching ? '가져오는 중…' : '네이버에서 가져오기'}
            </button>
          ) : null}
          <label>제목<input name="title" value={form.title} onChange={onChange} required /></label>
          {isLibrary ? (
            <label>본문<textarea name="body" value={form.body} onChange={onChange} rows={12} placeholder="자료실에 게시할 본문을 입력하세요. 줄바꿈은 그대로 표시됩니다." /></label>
          ) : null}
          {isSalon ? (
            <label>본문 (선택)<textarea name="content" value={form.content} onChange={onChange} rows={6} placeholder="비워 두면 요약을 본문으로 씁니다. 문단은 빈 줄로 구분됩니다." /></label>
          ) : null}
          <label>요약<textarea name="summary" value={form.summary} onChange={onChange} rows={3} placeholder={isLibrary ? '비워 두면 본문 앞부분이 목록에 표시됩니다.' : ''} /></label>
          {isLibrary ? (
            <>
              <label>PDF 올리기 (선택, {PDF_MAX_MB}MB까지)<input type="file" accept="application/pdf,.pdf" onChange={onPdfFile} disabled={busy} /></label>
              {pdf || form.file_url ? (
                <p style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span>첨부: <strong>{pdf ? pdf.name.normalize('NFC') : form.file_name || '첨부 파일'}</strong> {formatFileSize(pdf ? pdf.size : form.file_size)}</span>
                  <button type="button" className="btn btn--outline" onClick={removeAttachment} disabled={busy}>첨부 빼기</button>
                </p>
              ) : null}
              {!pdf && !isUploadedFile(form.file_url) ? (
                <>
                  <label>첨부 파일 링크 (선택)<input name="file_url" value={form.file_url} onChange={onChange} placeholder="강의 PDF·이미지 파일 주소 (예: 구글 드라이브 공유 링크)" /></label>
                  <label>첨부 파일 이름 (선택)<input name="file_name" value={form.file_name} onChange={onChange} placeholder="예: 2026 강의자료.pdf" /></label>
                </>
              ) : null}
            </>
          ) : null}
          <label>분류 (선택)
            <select name="category" value={form.category} onChange={onChange}>
              <option value="">선택 안 함 (여러 분야에 걸친 글)</option>
              {ALL_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.ko} ({c.name})</option>)}
            </select>
          </label>
          <label>대표 이미지 주소<input name="thumbnail" value={form.thumbnail} onChange={onChange} placeholder={isLibrary ? '비워 두면 PDF 첫 페이지가 표시됩니다' : '비워 두면 블로그 글의 이미지가 자동으로 들어갑니다'} /></label>
          <label>대표 이미지 파일 올리기 (다른 이미지를 쓰고 싶을 때만)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onThumbFile} disabled={uploading || busy} /></label>
          {uploading ? <p>이미지 올리는 중…</p> : null}
          {form.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={proxiedImageUrl(form.thumbnail)} alt="대표 이미지 미리보기" style={{ maxWidth: 320, width: '100%', borderRadius: 12 }} />
          ) : null}
          <div className="form-row">
            <label>게시일<input type="date" name="published_at" value={form.published_at} onChange={onChange} /></label>
            {isSalon ? <label>첫 화면 대표글 순서 (작은 숫자가 앞)<input type="number" name="display_order" value={form.display_order} onChange={onChange} /></label> : null}
          </div>
          <div className="form-row">
            <label className="check"><input type="checkbox" name="is_featured" checked={!!form.is_featured} onChange={onChange} /> 대표 글로 표시</label>
            <label>상태
              <select name="status" value={form.status} onChange={onChange}>
                <option value="published">게시</option>
                <option value="draft">임시저장</option>
              </select>
            </label>
          </div>
          {msg ? <p className={msg.includes('실패') || msg.includes('입력') ? 'form-error' : 'form-ok'}>{msg}</p> : null}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn--primary" disabled={busy || uploading}>{uploading ? '이미지 올리는 중…' : progress !== null && progress < 100 ? `PDF 올리는 중… ${progress}%` : busy ? '저장 중…' : editingId ? '수정 저장' : '등록하기'}</button>
            {editingId ? <button type="button" className="btn btn--outline" onClick={() => chooseType(type)}>수정 취소</button> : null}
          </div>
          {isLibrary ? <p style={{ color: '#667', fontSize: 14 }}>등록하면 <Link href="/library">자료실</Link>에 바로 게시되고, 카드를 클릭하면 본문 상세 페이지가 열립니다.</p> : null}
        </form>

        <h2 style={{ margin: '52px 0 16px' }}>등록된 글</h2>
        <div className="tabs" role="tablist" aria-label="목록 종류">
          {TYPES.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={listTab === t.id}
              className={listTab === t.id ? 'tab is-active' : 'tab'} onClick={() => setListTab(t.id)}>{t.label}</button>
          ))}
        </div>
        <div style={{ marginTop: 18, display: 'grid', gap: 12 }}>
          {listPosts.length === 0 ? <p style={{ color: '#667' }}>아직 등록된 글이 없습니다.</p> : listPosts.map((p) => (
            <div key={p.id} className="admin-item">
              <div>
                <strong>{p.title || '(제목 없음)'}</strong>
                <div style={{ color: '#667', fontSize: 14, marginTop: 4 }}>
                  {p.published_at || ''} {p.category ? '· ' + p.category : ''} {p.status === 'draft' ? '· 임시저장' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {listTab === 'library'
                  ? <Link className="btn btn--outline btn--sm" href={`/library/${p.id}`}>보기</Link>
                  : p.naver_url ? <a className="btn btn--outline btn--sm" href={p.naver_url} target="_blank" rel="noreferrer">보기</a> : null}
                <button type="button" className="btn btn--outline btn--sm" onClick={() => startEdit(p, listTab)}>수정</button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => remove(p, listTab)}>삭제</button>
              </div>
            </div>
          ))}
        </div>
        </>}
      </div>
    </section>
  )
}
