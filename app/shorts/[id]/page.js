import { cache } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getShort } from '@/lib/shorts'
import { shareMetadata } from '@/lib/shareMeta'
import { parseShort } from '@/lib/shortsLink'
import CopyLinkButton from '@/components/CopyLinkButton'
import ShortPlayer from '@/components/ShortPlayer'
import ShortThumb from '@/components/ShortThumb'
import styles from '@/components/Shorts.module.css'

export const revalidate = 60
// 처음 열릴 때 만들어 두고 1분마다 갱신합니다.
export const generateStaticParams = () => []

const loadShort = cache(getShort)

export async function generateMetadata({ params }) {
  const { id } = await params
  const short = await loadShort(id)
  if (!short) return { title: '영상을 찾을 수 없습니다' }
  return shareMetadata(short, `/shorts/${short.id}`)
}

// '주소 복사'로 공유한 쇼츠 한 편. 홈페이지 안에서 재생할 수 없는 영상은 이미지를 누르면 그 서비스로 이동합니다.
export default async function ShortPage({ params }) {
  const { id } = await params
  const short = await loadShort(id)
  const link = short && parseShort(short.url)
  if (!link) notFound()
  return (
    <article className="section" style={{ paddingTop: 32 }}>
      <div className={`container ${styles.single}`}>
        <Link href="/shorts" className={styles.back}>← 쇼츠 모음 전체 보기</Link>
        {link.embed ? <ShortPlayer link={link} title={short.title} /> : (
          <a href={link.url} target="_blank" rel="noreferrer" aria-label={`${short.title}, ${link.label}에서 보기`}>
            <ShortThumb thumbnail={short.thumbnail} label={link.label} />
          </a>
        )}
        <h1>{short.title}</h1>
        <div className={styles.singleActions}>
          <CopyLinkButton path={`/shorts/${short.id}`} />
          <a href={link.url} target="_blank" rel="noreferrer" className="btn btn--outline">{link.label}에서 보기 ↗</a>
        </div>
      </div>
    </article>
  )
}
