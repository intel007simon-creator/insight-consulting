'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

// 어드민의 '쇼츠 모음' 탭. 제목과 주소만 받고 이미지는 서버가 읽어 옵니다.
export default function ShortsAdmin({ getHeaders, draft }) {
  const [shorts, setShorts] = useState(null)
  const [url, setUrl] = useState(draft?.url || '')
  const [title, setTitle] = useState(draft?.title || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(draft ? { text: '영상 주소라서 쇼츠 모음으로 옮겼습니다. 제목을 확인하고 ‘등록하기’를 눌러 주세요.' } : null)

  const call = useCallback(async (method, body) => {
    const res = await fetch('/api/admin/shorts', {
      method,
      headers: { ...(await getHeaders()), 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || '요청을 처리하지 못했습니다.')
    return data
  }, [getHeaders])

  const reload = useCallback(async () => {
    try {
      setShorts((await call('GET')).shorts)
    } catch (e) { setMsg({ error: true, text: '목록을 불러오지 못했습니다: ' + e.message }) }
  }, [call])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- 서버 응답을 받은 뒤에만 상태를 바꿉니다.
  useEffect(() => { reload() }, [reload])

  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    try {
      const saved = await call('POST', { url, title })
      setMsg({ text: `“${saved.title}” 쇼츠를 ${saved.updated ? '수정' : '등록'}했습니다.` })
      setUrl(''); setTitle('')
      await reload()
    } catch (err) { setMsg({ error: true, text: '저장 실패: ' + err.message }) }
    setBusy(false)
  }

  async function remove(s) {
    if (!window.confirm(`“${s.title}” 쇼츠를 홈페이지에서 뺄까요? 원래 영상은 지워지지 않습니다.`)) return
    setMsg(null)
    try {
      await call('DELETE', { id: s.id })
      setMsg({ text: '홈페이지에서 뺐습니다.' })
      await reload()
    } catch (err) { setMsg({ error: true, text: '삭제 실패: ' + err.message }) }
  }

  function startEdit(s) {
    setUrl(s.url); setTitle(s.title); setMsg(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <form onSubmit={save} className="form" style={{ marginTop: 22 }}>
        <label>제목 (유튜브는 비워 두면 유튜브 제목이 들어갑니다)<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} /></label>
        <label>영상 주소<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/shorts/..." inputMode="url" required /></label>
        {msg ? <p role="status" className={msg.error ? 'form-error' : 'form-ok'}>{msg.text}</p> : null}
        <button className="btn btn--primary" disabled={busy}>{busy ? '저장 중…' : '등록하기'}</button>
        <p style={{ color: '#667', fontSize: 14 }}>등록하면 <Link href="/shorts">쇼츠 모음</Link>에 바로 나옵니다.</p>
      </form>

      <h2 style={{ margin: '52px 0 16px' }}>등록된 쇼츠</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        {!shorts ? <p style={{ color: '#667' }}>{msg?.error ? '' : '불러오는 중…'}</p>
          : shorts.length === 0 ? <p style={{ color: '#667' }}>아직 등록된 쇼츠가 없습니다.</p>
          : shorts.map((s) => (
            <div key={s.id} className="admin-item">
              <strong>{s.title}</strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a className="btn btn--outline btn--sm" href={s.url} target="_blank" rel="noreferrer">보기</a>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => startEdit(s)}>제목 수정</button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => remove(s)}>삭제</button>
              </div>
            </div>
          ))}
      </div>
    </>
  )
}
