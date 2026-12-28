'use client'
import { useEffect, useRef, useState } from 'react'
import { SITE } from '@/lib/site'

// 카카오톡 같은 앱 안의 브라우저는 navigator.clipboard를 막아 두기도 해서 예전 방식으로 한 번 더 시도합니다.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    el.readOnly = true
    el.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(el)
    el.select()
    el.setSelectionRange(0, text.length)
    let ok = false
    try { ok = document.execCommand('copy') } catch { /* 아래에서 직접 복사하도록 안내 */ }
    el.remove()
    return ok
  }
}

export default function CopyLinkButton({ path, title, className = 'btn btn--outline' }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    const url = `${SITE.domain}${path}`
    if (!(await copyText(url))) {
      window.prompt('아래 주소를 길게 눌러 복사해 주세요.', url)
      return
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button type="button" className={className} onClick={copy} aria-label={title ? `${title} 주소 복사` : undefined}>
      <span aria-live="polite">{copied ? '복사됨 ✓' : '주소 복사'}</span>
    </button>
  )
}
