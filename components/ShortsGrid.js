'use client'
import { useEffect, useRef, useState } from 'react'
import { proxiedImageUrl } from '@/lib/imageProxy'
import { parseShort } from '@/lib/shortsLink'
import styles from './Shorts.module.css'

function CardBody({ short, link }) {
  return (
    <>
      <span className={styles.thumb}>
        {short.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={proxiedImageUrl(short.thumbnail)} alt="" loading="lazy" />
        ) : <span className={styles.noImage}>{link.label}</span>}
        <span className={styles.play} aria-hidden="true" />
      </span>
      <span className={styles.title}>{short.title}</span>
      <span className={styles.source}>{link.label}{link.embed ? '' : '에서 보기 ↗'}</span>
    </>
  )
}

// 누르기 전에는 이미지만 보여 주고, 누르면 홈페이지 안에서 바로 재생합니다. 안에서 재생할 수 없는 주소는 새 창으로 엽니다.
export default function ShortsGrid({ shorts }) {
  const [playing, setPlaying] = useState(null)
  const dialog = useRef(null)

  useEffect(() => { if (playing) dialog.current?.showModal() }, [playing])
  const close = () => dialog.current?.close()

  return (
    <>
      <div className={styles.grid}>
        {shorts.map((short) => {
          const link = parseShort(short.url)
          if (!link) return null
          return link.embed ? (
            <button key={short.id} type="button" className={styles.card} onClick={() => setPlaying({ ...link, title: short.title })}>
              <CardBody short={short} link={link} />
            </button>
          ) : (
            <a key={short.id} className={styles.card} href={link.url} target="_blank" rel="noreferrer">
              <CardBody short={short} link={link} />
            </a>
          )
        })}
      </div>
      {playing ? (
        <dialog ref={dialog} className={styles.dialog} aria-label={playing.title} onClose={() => setPlaying(null)}
          onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div className={styles.player}>
            {/* 유튜브는 어느 사이트에서 재생하는지 알 수 없으면 재생을 막으므로 referrerPolicy가 필요합니다. */}
            <iframe
              src={playing.embed} title={playing.title} className={playing.platform === 'instagram' ? styles.instagram : undefined}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <div className={styles.actions}>
              <a href={playing.url} target="_blank" rel="noreferrer">{playing.label}에서 보기 ↗</a>
              <button type="button" onClick={close}>닫기</button>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  )
}
