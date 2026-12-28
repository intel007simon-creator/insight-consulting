'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import DailyChart from '@/components/DailyChart'
import { useAdminUser } from '@/lib/useAdminUser'
import styles from './stats.module.css'

const RANGES = [{ days: 7, label: '최근 7일' }, { days: 30, label: '최근 30일' }]
const TYPE_LABELS = { salon: '미래살롱', travel: '세계여행', interview: '인터뷰', library: '자료실' }
const VIEWS = { key: 'pageviews', label: '조회수', color: '#2563eb' }
const VISITORS = { key: 'visitors', label: '방문자', color: '#f47230' }
const TOP = 20
const num = (n) => Number(n).toLocaleString('ko-KR')

// 주소가 바뀌면 다시 부르고, 부르는 동안에는 이전 결과를 그대로 둡니다.
function useStats(user, query) {
  const [state, setState] = useState({ query: null, data: null, error: '' })
  useEffect(() => {
    if (!user || !query) return
    let gone = false
    ;(async () => {
      try {
        const res = await fetch('/api/admin/stats?' + query, { headers: { Authorization: `Bearer ${await user.getIdToken()}` } })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        if (!gone) setState({ query, data, error: '' })
      } catch (e) {
        if (!gone) setState({ query, data: null, error: e.message || '통계를 불러오지 못했습니다.' })
      }
    })()
    return () => { gone = true }
  }, [user, query])
  return { ...state, loading: state.query !== query }
}

function DailyTable({ rows, series }) {
  return (
    <details className={styles.details}>
      <summary>날짜별 숫자 보기</summary>
      <table className={styles.table}>
        <thead><tr><th>날짜</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
        <tbody>
          {rows.slice().reverse().map((r) => (
            <tr key={r.date}><td>{r.date}</td>{series.map((s) => <td key={s.key}>{num(r[s.key])}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function Setup() {
  return (
    <div className="notice">
      <h3>Vercel 통계 연결이 필요합니다</h3>
      <p style={{ marginTop: 8 }}>
        Vercel에서 만든 토큰을 프로젝트의 Environment Variables에 <code>ANALYTICS_API_TOKEN</code> 이름으로 넣고 다시 배포하면 이 화면에 통계가 나옵니다.
      </p>
    </div>
  )
}

function PostDetail({ user, days, post, onClose }) {
  const query = post.paths.length
    ? new URLSearchParams([['days', days], ...post.paths.map((p) => ['path', p])]).toString() : ''
  const { data, error, loading } = useStats(user, query)
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <h2>{post.title}</h2>
        <button type="button" className="btn btn--outline" onClick={onClose}>전체 보기</button>
      </div>
      {!query ? <p className={styles.note}>이 기간에는 조회가 없습니다.</p>
        : error ? <p className={styles.error}>{error}</p>
          : !data ? <p className={styles.note}>불러오는 중…</p> : (
            <div className={loading ? styles.stale : undefined}>
              <DailyChart rows={data.daily} series={[VIEWS, VISITORS]} />
              <DailyTable rows={data.daily} series={[VIEWS, VISITORS]} />
            </div>
          )}
    </div>
  )
}

export default function StatsPage() {
  const user = useAdminUser()
  const [days, setDays] = useState(7)
  const [type, setType] = useState('all')
  const [picked, setPicked] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const { data, error, loading } = useStats(user, `days=${days}`)

  if (user === undefined) return <section className="section"><div className="container"><p>확인 중…</p></div></section>
  if (!user) {
    return (
      <section className="section">
        <div className="container">
          <h1>방문 통계</h1>
          <p style={{ margin: '14px 0 24px' }}>관리자로 로그인하면 볼 수 있습니다.</p>
          <Link href="/admin" className="btn btn--primary">로그인하러 가기</Link>
        </div>
      </section>
    )
  }

  const ready = data && !data.setup
  const posts = ready ? data.posts.filter((p) => type === 'all' || p.type === type) : []
  const shown = showAll ? posts : posts.slice(0, TOP)
  const post = ready && picked ? data.posts.find((p) => p.key === picked) : null
  const today = ready ? data.daily[data.daily.length - 1] : null

  function pick(key) {
    setPicked(key)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="section" style={{ paddingTop: 44 }}>
      <div className="container" style={{ maxWidth: 960 }}>
        <div className={styles.head}>
          <h1>방문 통계</h1>
          <div className={styles.switch} role="group" aria-label="기간">
            {RANGES.map((r) => (
              <button key={r.days} type="button" aria-pressed={days === r.days} onClick={() => setDays(r.days)}>{r.label}</button>
            ))}
          </div>
        </div>

        {error ? <p className={styles.error}>{error}</p> : null}
        {!data && !error ? <p className={styles.note}>불러오는 중…</p> : null}
        {data?.setup ? <Setup /> : null}

        {ready ? (
          <div className={loading ? styles.stale : undefined}>
            {post ? <PostDetail key={post.key} user={user} days={days} post={post} onClose={() => setPicked(null)} /> : (
              <div className={styles.card}>
                <dl className={styles.tiles}>
                  <div><dt>오늘 방문자</dt><dd>{num(today.visitors)}</dd></div>
                  <div><dt>오늘 조회수</dt><dd>{num(today.pageviews)}</dd></div>
                  <div><dt>기간 방문자</dt><dd>{num(data.total.visitors)}</dd></div>
                  <div><dt>기간 조회수</dt><dd>{num(data.total.pageviews)}</dd></div>
                </dl>
                <DailyChart rows={data.daily} series={[VIEWS, VISITORS]} />
                <DailyTable rows={data.daily} series={[VIEWS, VISITORS]} />
              </div>
            )}
            <p className={styles.note}>하루는 한국 시간 오전 9시부터 다음 날 오전 9시까지입니다. 관리자 화면 방문은 빠져 있고, 숫자는 5분마다 새로 고쳐집니다.</p>

            <div className={styles.head} style={{ marginTop: 44 }}>
              <h2>글별 조회수</h2>
              <select className={styles.select} aria-label="글 종류" value={type} onChange={(e) => { setType(e.target.value); setShowAll(false) }}>
                <option value="all">모든 글</option>
                {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <p className={styles.note}>조회가 많은 순서이고, 같으면 최신 글이 먼저 나옵니다. 글 제목을 누르면 그 글의 일자별 조회수가 위에 나옵니다. 네이버로 바로 연결되는 글은 카드를 누른 횟수를 2026년 12월 28일 저녁부터 셉니다.</p>
            {posts.length === 0 ? <p className={styles.note}>공개된 글이 없습니다.</p> : (
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <thead><tr><th>글</th><th>홈페이지에서<br />읽음</th><th>네이버로<br />이동</th><th>합계</th></tr></thead>
                  <tbody>
                    {shown.map((p) => (
                      <tr key={p.key} className={p.key === picked ? styles.picked : undefined}>
                        <td>
                          <button type="button" onClick={() => pick(p.key)}>{p.title}</button>
                          <small>{TYPE_LABELS[p.type]}</small>
                        </td>
                        <td>{num(p.reads)}</td><td>{num(p.opens)}</td><td><strong>{num(p.total)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {posts.length > shown.length ? (
              <button type="button" className="btn btn--outline" style={{ marginTop: 16 }} onClick={() => setShowAll(true)}>나머지 {posts.length - shown.length}편 더 보기</button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
