'use client'
import { useCallback, useEffect, useState } from 'react'
import { hasPasskeyHere, passkeyCall, passkeySupported, registerPasskey } from '@/lib/passkeyClient'

// 로그인한 관리자 화면 맨 위. 이 기기에 아직 없으면 등록 버튼을, 있으면 접힌 목록만 보여 줍니다.
export default function PasskeySettings({ getHeaders }) {
  const [here, setHere] = useState(hasPasskeyHere)
  const [passkeys, setPasskeys] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const reload = useCallback(async () => {
    try {
      setPasskeys((await passkeyCall('list', {}, await getHeaders())).passkeys)
    } catch (e) { setMsg({ error: true, text: e.message }) }
  }, [getHeaders])

  useEffect(() => { reload() }, [reload])

  async function register() {
    setBusy(true); setMsg(null)
    try {
      if (await registerPasskey(await getHeaders())) {
        setHere(true)
        setMsg({ text: '등록했습니다. 다음부터는 얼굴이나 지문으로 바로 들어옵니다.' })
        await reload()
      }
    } catch (e) { setMsg({ error: true, text: e.message }) }
    setBusy(false)
  }

  async function remove(p) {
    if (!window.confirm(`${p.label}에서 등록한 얼굴 인식을 지울까요? 지우면 그것으로는 들어올 수 없습니다.`)) return
    setMsg(null)
    try {
      await passkeyCall('delete', { id: p.id }, await getHeaders())
      await reload()
    } catch (e) { setMsg({ error: true, text: e.message }) }
  }

  if (!passkeySupported()) return null
  // 기기에 표시가 남아 있어도 서버에서 모두 지웠으면 다시 등록해야 합니다.
  const registered = here && passkeys?.length !== 0
  const button = (label, kind) => (
    <button type="button" className={`btn ${kind}`} onClick={register} disabled={busy}>{busy ? '등록 중…' : label}</button>
  )
  return (
    <div style={{ margin: '20px 0 26px' }}>
      {registered ? null : (
        <div style={{ background: 'var(--blue-50)', borderRadius: 14, padding: '20px 22px' }}>
          <strong>다음부터 얼굴로 바로 들어오세요</strong>
          <p style={{ margin: '6px 0 14px' }}>한 번만 등록하면 구글 로그인 없이 얼굴이나 지문으로 들어옵니다.</p>
          {button('얼굴 인식 등록하기', 'btn--primary')}
        </div>
      )}
      {msg ? <p role="status" className={msg.error ? 'form-error' : undefined} style={{ margin: '12px 0' }}>{msg.text}</p> : null}
      {passkeys?.length ? (
        <details style={{ marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>얼굴 인식 등록 {passkeys.length}건</summary>
          <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0' }}>
            {passkeys.map((p) => (
              <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span>{p.label} · {new Date(p.created_at).toLocaleDateString('ko-KR')}</span>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => remove(p)}>지우기</button>
              </li>
            ))}
          </ul>
          {here ? button('이 기기 다시 등록하기', 'btn--outline btn--sm') : null}
        </details>
      ) : null}
    </div>
  )
}
