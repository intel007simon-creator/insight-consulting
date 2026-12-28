// PDF 첫 페이지를 JPEG 이미지로 만듭니다. 어드민 브라우저에서만 씁니다.
const WIDTH = 960

export async function renderPdfThumb(url) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.min.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'
  const task = pdfjs.getDocument({
    url,
    // 글꼴이 들어 있지 않은 한글 PDF도 글자가 나오게 합니다.
    cMapUrl: '/pdfjs/cmaps/',
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    wasmUrl: '/pdfjs/wasm/',
    iccUrl: '/pdfjs/iccs/',
    // Vercel Blob은 다른 주소에서 나눠 받기(Range 사전 요청)를 허용하지 않아 파일을 통째로 받습니다.
    disableRange: true,
  })
  try {
    const page = await (await task.promise).getPage(1)
    const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await page.render({ canvas, viewport, background: '#ffffff' }).promise
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
    if (!blob) throw new Error('이미지를 만들지 못했습니다.')
    return blob
  } finally {
    await task.destroy()
  }
}
