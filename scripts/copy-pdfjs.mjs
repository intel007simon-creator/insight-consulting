// PDF 첫 페이지 썸네일(lib/pdfThumb.js)에 필요한 pdf.js 파일을 public/pdfjs로 복사합니다. dev/build 전에 자동 실행됩니다.
import { cpSync, mkdirSync, rmSync } from 'node:fs'

const from = 'node_modules/pdfjs-dist/'
const to = 'public/pdfjs/'
rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
cpSync(from + 'legacy/build/pdf.worker.min.mjs', to + 'pdf.worker.min.mjs')
for (const dir of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) cpSync(from + dir, to + dir, { recursive: true })
