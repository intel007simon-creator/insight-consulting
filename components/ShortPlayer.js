import styles from './Shorts.module.css'

// 유튜브는 어느 사이트에서 재생하는지 알 수 없으면 재생을 막으므로 referrerPolicy가 필요합니다.
export default function ShortPlayer({ link, title }) {
  return (
    <iframe
      src={link.embed} title={title} className={link.platform === 'instagram' ? `${styles.frame} ${styles.instagram}` : styles.frame}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
