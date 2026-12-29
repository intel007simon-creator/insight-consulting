import { proxiedImageUrl } from '@/lib/imageProxy'
import styles from './Shorts.module.css'

export default function ShortThumb({ thumbnail, label }) {
  return (
    <span className={styles.thumb}>
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={proxiedImageUrl(thumbnail)} alt="" loading="lazy" />
      ) : <span className={styles.noImage}>{label}</span>}
      <span className={styles.play} aria-hidden="true" />
    </span>
  )
}
