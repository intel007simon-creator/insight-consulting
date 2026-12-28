import { cache } from 'react'
import { notFound } from 'next/navigation'
import { getInterviewPost } from '@/lib/interview'
import { shareMetadata } from '@/lib/shareMeta'
import BlogPostPage from '@/components/BlogPostPage'

export const revalidate = 60
// 처음 열릴 때 만들어 두고 1분마다 갱신합니다.
export const generateStaticParams = () => []

const loadPost = cache(getInterviewPost)

export async function generateMetadata({ params }) {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) return { title: '글을 찾을 수 없습니다' }
  return shareMetadata(post, `/interview/${post.id}`)
}

export default async function InterviewPost({ params }) {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) notFound()
  return <BlogPostPage post={post} path={`/interview/${post.id}`} listHref="/interview" listLabel="인터뷰" />
}
