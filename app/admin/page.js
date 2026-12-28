'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getDb, getAuthClient, getStorageClient } from '@/lib/firebase'
import { ALL_CATEGORIES } from '@/lib/categories'
import { getAllTravelPostsForAdmin, TRAVEL_COLLECTION } from '@/lib/travel'
import { getAllLibraryPostsForAdmin, LIBRARY_COLLECTION } from '@/lib/library'
import { proxiedImageUrl } from '@/lib/imageUrl'

function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function slugify(s) {
  return (s || '').toString().trim().toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, '').replace(/\s+/g, '-').slice(0, 80)
}

const selStyle = { width: '100%', padding: '12px 14px', border: '1px solid #d9dee6', borderRadius: 10, fontSize: 15, background: '#fff' }
const ck = { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#445', cursor: 'pointer' }
const btnSm = { padding: '7px 14px', fontSize: 13, borderRadius: 999, border: '1px solid #d9dee6', background: '#fff', cursor: 'pointer' }

export default function Admin() {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [type, setType] = useState('travel')
  const [listTab, setListTab] = useState('travel')
  const [travelItems, setTravelItems] = useState([])
  const [libraryItems, setLibraryItems] = useState([])
  const [editingId, setEditingId] = useState(null)
  const EMPTY = { title: '', body: '', naver_url: '', summary: '', category: '', thumbnail: '', published_at: todayStr(), display_order: 999, is_featured: false, status: 'published', file_url: '', file_name: '' }
  const [form, setForm] = useState(EMPTY)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const TYPES = {
    travel: { collection: TRAVEL_COLLECTION, label: '양성길의세계여행', desc: '세계여행 글을 등록하면 여행 페이지에 카드로 표시되고, 클릭하면 네이버 블로그 원문으로 이동합니다.', hint: '네이버 블로그 글 주소를 붙여넣으세요.' },
    salon: { collection: 'salon_posts', label: '미래살롱', desc: '미래살롱 글을 등록하면 미래살롱 페이지에 카드로 표시되고, 클릭하면 네이버 블로그 원문으로 이동합니다.', hint: '네이버 블로그 글 주소를 붙여넣으세요.' },
    interview: { collection: 'interview_posts', label: '인터뷰', desc: '인터뷰 글을 등록하면 인터뷰 페이지에 카드로 표시되고, 클릭하면 네이버 블로그 원문으로 이동합니다.', hint: '네이버 블로그 글 주소를 붙여넣으세요.' },
    library: { collection: LIBRARY_COLLECTION, label: '자료실', desc: '자료실 글을 제목과 본문으로 직접 써서 게시합니다. 강의 PDF·명함 등 첨부 파일 링크도 넣을 수 있습니다.', hint: '외부 링크가 있을 때만 입력하세요. (선택)' },
  }

  async function reloadTravel() { try { setTravelItems(await getAllTravelPostsForAdmin()) } catch (e) { setMsg('여행 목록 불러오기 실패: ' + e.message) } }
  async function reloadLibrary() { try { setLibraryItems(await getAllLibraryPostsForAdmin()) } catch (e) { setMsg('자료실 목록 불러오기 실패: ' + e.message) } }

  useEffect(() => {
    let unsub = null
    ;(async () => {
      try {
        const { onAuthStateChanged } = await import('firebase/auth')
        unsub = onAuthStateChanged(getAuthClient(), (u) => {
          setUser(u); setReady(true)
          if (u) { reloadTravel(); reloadLibrary() }
        })
      } catch (e) { setMsg('Firebase 초기화 오류: ' + e.message); setReady(true) }
    })()
    return () => { if (unsub) unsub() }
  }, [])

  async function login(e) {
    e.preventDefault(); setBusy(true); setMsg('')
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      await signInWithEmailAndPassword(getAuthClient(), email.trim(), pw)
    } catch (err) { setMsg('로그인 실패: ' + (err.code || err.message)) }
    setBusy(false)
  }
  async function logout() { const { signOut } = await import('firebase/auth'); await signOut(getAuthClient()) }

  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg('')
    try {
      if (!form.title.trim()) throw new Error('제목을 입력해 주세요.')
      if (type === 'library') {
        if (!form.body.trim() && !form.naver_url.trim()) throw new Error('본문을 입력해 주세요.')
      } else if (!form.naver_url.trim()) throw new Error('네이버 블로그 글 주소를 입력해 주세요.')
      const cfg = TYPES[type]
      const { collection, addDoc, doc, setDoc, serverTimestamp } = await import('firebase/firestore')
      const payload = {
        title: form.title.trim(),
        naver_url: form.naver_url.trim(),
        summary: form.summary.trim() || (type === 'library' ? form.body.trim().replace(/\s+/g, ' ').slice(0, 140) : ''),
        category: form.category || '',
        thumbnail: form.thumbnail.trim(),
        published_at: form.published_at || todayStr(),
        display_order: Number(form.display_order) || 999,
        is_featured: !!form.is_featured,
        status: form.status || 'published',
        slug: slugify(form.title),
        updated_at: serverTimestamp(),
        ...(type === 'library' ? { body: form.body.trim(), file_url: form.file_url.trim(), file_name: form.file_name.trim() } : {}),
      }
      if (editingId) {
        await setDoc(doc(getDb(), cfg.collection, editingId), payload, { merge: true })
        setMsg('수정했습니다.')
      } else {
        await addDoc(collection(getDb(), cfg.collection), { ...payload, created_at: serverTimestamp() })
        setMsg(cfg.label + '에 등록했습니다.')
      }
      setForm({ ...EMPTY, published_at: todayStr() }); setEditingId(null)
      if (type === 'library') await reloadLibrary(); else await reloadTravel()
    } catch (err) { setMsg('저장 실패: ' + (err.code || err.message)) }
    setBusy(false)
  }

  async function remove(col, id) {
    if (!confirm('이 글을 삭제할까요?')) return
    try {
      const { doc, deleteDoc } = await import('firebase/firestore')
      await deleteDoc(doc(getDb(), col, id))
      setMsg('삭제했습니다.')
      if (col === LIBRARY_COLLECTION) await reloadLibrary(); else await reloadTravel()
    } catch (err) { setMsg('삭제 실패: ' + (err.code || err.message)) }
  }

  if (!ready) return <section className="section"><div className="container"><p>불러오는 중…</p></div></section>

  if (!user) {
    return (
      <section className="section"><div className="container" style={{ maxWidth: 440 }}>
        <span className="eyebrow">Admin</span><h1 style={{ margin: '10px 0 8px' }}>관리자 로그인</h1>
        <p className="lead" style={{ marginBottom: 26 }}>등록된 관리자 계정으로 로그인해 주세요.</p>
        <form onSubmit={login} style={{ display: 'grid', gap: 14 }}>
          <label className="field"><span>이메일</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field"><span>비밀번호</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
          {msg ? <p style={{ color: '#c0392b', fontSize: 14 }}>{msg}</p> : null}
          <button className="btn btn--primary" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button>
        </form>
      </div></section>
    )
  }

  const cfg = TYPES[type]
  const listItems = listTab === 'library' ? libraryItems : travelItems
  const listCol = listTab === 'library' ? LIBRARY_COLLECTION : TRAVEL_COLLECTION

  return (
    <section className="section"><div className="container" style={{ maxWidth: 860 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div><span className="eyebrow">Admin</span><h1 style={{ margin: '8px 0 0' }}>글 등록</h1></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: '#778' }}>{user.email}</span>
          <button onClick={logout} style={btnSm}>로그아웃</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, margin: '26px 0 6px', flexWrap: 'wrap' }}>
        {Object.entries(TYPES).map(([k, v]) => (
          <button key={k} type="button" onClick={() => { setType(k); setEditingId(null); setForm({ ...EMPTY, published_at: todayStr() }) }}
            style={{ ...btnSm, padding: '10px 18px', fontSize: 14, fontWeight: 600, ...(type === k ? { background: '#0d2a6b', color: '#fff', borderColor: '#0d2a6b' } : {}) }}>{v.label}</button>
        ))}
      </div>
      <p style={{ color: '#667', fontSize: 14, margin: '6px 0 20px' }}>{cfg.desc}</p>

      <form onSubmit={save} style={{ display: 'grid', gap: 16, background: '#f7f9fc', border: '1px solid #e6ebf2', borderRadius: 16, padding: 24 }}>
        <label className="field"><span>제목 *</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="글 제목" required /></label>
        {type === 'library' ? (
          <label className="field"><span>본문 *</span>
            <textarea value={form.body} onChange={(e) => set('body', e.target.value)} rows={12} placeholder="자료실에 게시할 본문을 입력하세요. 줄바꿈은 그대로 표시됩니다." style={{ ...selStyle, resize: 'vertical', lineHeight: 1.7 }} /></label>
        ) : null}
        <label className="field"><span>{type === 'library' ? '외부 링크 (선택)' : '네이버 블로그 글 주소 *'}</span>
          <input value={form.naver_url} onChange={(e) => set('naver_url', e.target.value)} placeholder="https://blog.naver.com/..." required={type !== 'library'} />
          <small style={{ color: '#889', fontSize: 12.5 }}>{cfg.hint}</small></label>
        <label className="field"><span>요약 (선택)</span>
          <textarea value={form.summary} onChange={(e) => set('summary', e.target.value)} rows={3} placeholder={type === 'library' ? '비워 두면 본문 앞부분이 목록에 표시됩니다.' : '목록 카드에 표시될 짧은 설명'} style={{ ...selStyle, resize: 'vertical' }} /></label>
        {type === 'library' ? (
          <>
            <label className="field"><span>첨부 파일 링크 (선택)</span>
              <input value={form.file_url} onChange={(e) => set('file_url', e.target.value)} placeholder="강의 PDF·이미지 파일 주소 (예: 구글 드라이브 공유 링크)" />
              <small style={{ color: '#889', fontSize: 12.5 }}>PDF나 명함 이미지를 올린 곳의 공유 링크를 붙여넣으면 상세 페이지에 ‘첨부 파일 열기’ 버튼이 생깁니다.</small></label>
            <label className="field"><span>첨부 파일 이름 (선택)</span>
              <input value={form.file_name} onChange={(e) => set('file_name', e.target.value)} placeholder="예: 2026 강의자료.pdf" /></label>
          </>
        ) : null}
        {type !== 'library' ? (
          <label className="field"><span>분류</span>
            <select value={form.category} onChange={(e) => set('category', e.target.value)} style={selStyle}>
              <option value="">분류 없음</option>
              {ALL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>
        ) : null}
        <ThumbnailField value={form.thumbnail} onChange={(v) => set('thumbnail', v)} naverUrl={form.naver_url} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <label className="field"><span>날짜</span>
            <input type="date" value={form.published_at} onChange={(e) => set('published_at', e.target.value)} /></label>
          <label className="field"><span>정렬 순서 (작을수록 앞)</span>
            <input type="number" value={form.display_order} onChange={(e) => set('display_order', e.target.value)} /></label>
        </div>
        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={ck}><input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> 대표 글</label>
          <label style={ck}><input type="checkbox" checked={form.status === 'draft'} onChange={(e) => set('status', e.target.checked ? 'draft' : 'published')} /> 임시저장 (공개 안 함)</label>
        </div>
        {msg ? <p style={{ color: msg.includes('실패') || msg.includes('입력') ? '#c0392b' : '#1a7f37', fontSize: 14, margin: 0 }}>{msg}</p> : null}
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn--primary" disabled={busy}>{busy ? '저장 중…' : editingId ? '수정 저장' : cfg.label + '에 등록'}</button>
          {editingId ? <button type="button" className="btn btn--ghost" onClick={() => { setEditingId(null); setForm({ ...EMPTY, published_at: todayStr() }) }}>취소</button> : null}
        </div>
        <p style={{ color: '#889', fontSize: 13, margin: 0 }}>
          {type === 'library'
            ? <>등록하면 <Link href="/library" style={{ color: '#0d2a6b', fontWeight: 600 }}>자료실</Link>에 바로 게시됩니다. 카드를 클릭하면 본문을 읽는 상세 페이지가 열립니다.</>
            : '등록하면 해당 페이지 목록에 바로 표시됩니다. 대표 이미지를 비워 두면 네이버 블로그 대표 이미지를 자동으로 가져옵니다.'}
        </p>
      </form>

      <h2 style={{ margin: '44px 0 14px', fontSize: 22 }}>등록된 글</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['travel', '양성길의세계여행'], ['library', '자료실']].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setListTab(k)}
            style={{ ...btnSm, fontWeight: 600, ...(listTab === k ? { background: '#0d2a6b', color: '#fff', borderColor: '#0d2a6b' } : {}) }}>{label}</button>
        ))}
      </div>
      {listItems.length === 0 ? <p style={{ color: '#889' }}>아직 등록된 글이 없습니다.</p> : (
        <div style={{ display: 'grid', gap: 10 }}>
          {listItems.map((p) => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, border: '1px solid #e6ebf2', borderRadius: 12, padding: '14px 18px', background: '#fff' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</div>
                <div style={{ fontSize: 12.5, color: '#889', marginTop: 3 }}>
                  {p.published_at}{p.category ? ' · ' + p.category : ''}{p.status === 'draft' ? ' · 임시저장' : ''}{p.is_featured ? ' · 대표' : ''} · 순서 {p.display_order ?? 999}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                {listTab === 'library' ? (
                  <a href={`/library/${p.id}`} target="_blank" rel="noreferrer" style={{ ...btnSm, textDecoration: 'none', color: 'inherit' }}>보기</a>
                ) : p.naver_url ? (
                  <a href={p.naver_url} target="_blank" rel="noreferrer" style={{ ...btnSm, textDecoration: 'none', color: 'inherit' }}>보기</a>
                ) : null}
                <button type="button" style={btnSm} onClick={() => { setType(listTab); setEditingId(p.id); setForm({ ...EMPTY, ...p, published_at: p.published_at || todayStr() }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>수정</button>
                <button type="button" style={{ ...btnSm, color: '#c0392b' }} onClick={() => remove(listCol, p.id)}>삭제</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div></section>
  )
}

function ThumbnailField({ value, onChange, naverUrl }) {
  const [upMsg, setUpMsg] = useState('')
  const [uploading, setUploading] = useState(false)
  const [fetching, setFetching] = useState(false)

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setUpMsg('')
    try {
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage')
      const path = `post-thumbnails/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      const r = ref(getStorageClient(), path)
      await uploadBytes(r, file, { contentType: file.type })
      const url = await getDownloadURL(r)
      onChange(url); setUpMsg('이미지를 올렸습니다.')
    } catch (err) { setUpMsg('업로드 실패: ' + (err.code || err.message)) }
    setUploading(false)
  }

  async function fetchFromNaver() {
    if (!naverUrl?.trim()) { setUpMsg('먼저 네이버 블로그 글 주소를 입력해 주세요.'); return }
    setFetching(true); setUpMsg('')
    try {
      const res = await fetch('/api/og-image?url=' + encodeURIComponent(naverUrl.trim()))
      const data = await res.json()
      if (data?.image) { onChange(data.image); setUpMsg('네이버 대표 이미지를 가져왔습니다.') }
      else setUpMsg('대표 이미지를 찾지 못했습니다.')
    } catch (err) { setUpMsg('가져오기 실패: ' + err.message) }
    setFetching(false)
  }

  return (
    <div className="field">
      <span>대표 이미지 (선택)</span>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ ...btnSm, display: 'inline-block' }}>
          {uploading ? '올리는 중…' : '이미지 파일 올리기'}
          <input type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
        </label>
        <button type="button" style={btnSm} onClick={fetchFromNaver} disabled={fetching}>{fetching ? '가져오는 중…' : '네이버에서 가져오기'}</button>
        {value ? <button type="button" style={{ ...btnSm, color: '#c0392b' }} onClick={() => onChange('')}>이미지 지우기</button> : null}
      </div>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="또는 이미지 주소(URL) 붙여넣기" style={{ marginTop: 10 }} />
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={proxiedImageUrl(value)} alt="대표 이미지 미리보기" style={{ marginTop: 12, maxWidth: 260, width: '100%', borderRadius: 12, display: 'block' }} />
      ) : null}
      {upMsg ? <small style={{ color: upMsg.includes('실패') || upMsg.includes('못') || upMsg.includes('먼저') ? '#c0392b' : '#1a7f37', fontSize: 12.5 }}>{upMsg}</small> : null}
    </div>
  )
}
