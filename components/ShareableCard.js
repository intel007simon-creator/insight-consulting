import CopyLinkButton from './CopyLinkButton'

// 글 카드의 '블로그에서 보기' 오른쪽 빈자리에 '주소 복사' 버튼을 얹습니다. 카드 전체가 링크라서 버튼은 링크 바깥에 둡니다.
export default function ShareableCard({ path, title, children }) {
  return (
    <div className="sharecard">
      {children}
      <CopyLinkButton path={path} title={title} className="sharecard__copy" />
    </div>
  )
}
