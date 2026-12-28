'use client'
import { useEffect, useRef, useState } from 'react'
import styles from './DailyChart.module.css'

const H = 260
const PAD = { top: 16, right: 22, bottom: 28, left: 44 }
const num = (n) => Number(n).toLocaleString('ko-KR')
const short = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`

// 눈금은 정수로만, 4칸 안팎
function ticks(max) {
  const pow = 10 ** Math.floor(Math.log10(Math.max(max, 4) / 4))
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((s) => s * 4 >= max))
  const top = Math.max(1, Math.ceil(max / step))
  return Array.from({ length: top + 1 }, (_, i) => i * step)
}

// rows: [{ date: 'YYYY-MM-DD', ... }], series: [{ key, label, color }]
export default function DailyChart({ rows, series }) {
  const box = useRef(null)
  const [width, setWidth] = useState(720)
  const [at, setAt] = useState(null)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, e.contentRect.width)))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const yTicks = ticks(Math.max(...rows.flatMap((r) => series.map((s) => r[s.key]))))
  const yMax = yTicks[yTicks.length - 1]
  const plotW = width - PAD.left - PAD.right
  const x = (i) => PAD.left + (rows.length > 1 ? (i / (rows.length - 1)) * plotW : plotW / 2)
  const y = (v) => H - PAD.bottom - (v / yMax) * (H - PAD.top - PAD.bottom)
  const every = Math.ceil(rows.length / Math.max(2, Math.floor(plotW / 56)))
  const last = rows.length - 1
  const row = at === null ? null : rows[Math.min(at, last)]

  function move(e) {
    const left = e.currentTarget.getBoundingClientRect().left
    const i = Math.round(((e.clientX - left - PAD.left) / plotW) * last)
    setAt(Math.min(last, Math.max(0, i)))
  }
  function key(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setAt((i) => Math.min(last, Math.max(0, (i ?? last) + (e.key === 'ArrowLeft' ? -1 : 1))))
  }

  return (
    <div className={styles.wrap}>
      <ul className={styles.legend}>
        {series.map((s) => <li key={s.key}><i style={{ background: s.color }} />{s.label}</li>)}
      </ul>
      <div className={styles.plot} ref={box}>
        <svg width={width} height={H} role="img" tabIndex={0}
          aria-label={`일자별 ${series.map((s) => s.label).join(', ')} 그래프. 화살표 키로 날짜를 옮길 수 있습니다.`}
          onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}
          onKeyDown={key} onFocus={() => setAt((i) => i ?? last)} onBlur={() => setAt(null)}>
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className={t ? styles.grid : styles.axis} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{num(t)}</text>
            </g>
          ))}
          {rows.map((r, i) => (last - i) % every === 0
            ? <text key={r.date} x={x(i)} y={H - 8} textAnchor="middle">{short(r.date)}</text> : null)}
          {row ? <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={H - PAD.bottom} className={styles.cross} /> : null}
          {series.map((s) => (
            <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
              points={rows.map((r, i) => `${x(i)},${y(r[s.key])}`).join(' ')} />
          ))}
          {series.map((s) => (
            <circle key={s.key} cx={x(row ? at : last)} cy={y((row || rows[last])[s.key])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />
          ))}
        </svg>
        {row ? (
          <div className={styles.tip} style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
            <span>{short(row.date)}</span>
            {series.map((s) => <div key={s.key}><i style={{ background: s.color }} /><strong>{num(row[s.key])}</strong> {s.label}</div>)}
          </div>
        ) : null}
      </div>
    </div>
  )
}
