'use client'
import { useEffect, useRef, useState } from 'react'
import { parseShort } from '@/lib/shortsLink'
import CopyLinkButton from './CopyLinkButton'
import ShortPlayer from './ShortPlayer'
import ShortThumb from './ShortThumb'
import styles from './Shorts.module.css'

function CardBody({ short, link }) {
  return (
    <>
      <ShortThumb thumbnail={short.thumbnail} label={link.label} />
      <span className={styles.title}>{short.title}</span>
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
          return (
            <div key={short.id}>
              {link.embed ? (
                <button type="button" className={styles.card} onClick={() => setPlaying({ ...link, title: short.title })}>
                  <CardBody short={short} link={link} />
                </button>
              ) : (
                <a className={styles.card} href={link.url} target="_blank" rel="noreferrer">
                  <CardBody short={short} link={link} />
                </a>
              )}
              <div className={styles.meta}>
                <span>{link.label}{link.embed ? '' : '에서 보기 ↗'}</span>
                <CopyLinkButton path={`/shorts/${short.id}`} title={short.title} className={styles.copy} />
              </div>
            </div>
          )
        })}
      </div>
      {playing ? (
        <dialog ref={dialog} className={styles.dialog} aria-label={playing.title} onClose={() => setPlaying(null)}
          onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div className={styles.player}>
            <ShortPlayer link={playing} title={playing.title} />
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
