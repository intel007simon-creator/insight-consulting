import AdminNav from '@/components/AdminNav'

export const metadata = { title: '관리자', robots: { index: false, follow: false } }
export default function AdminLayout({ children }) { return <><AdminNav />{children}</> }
