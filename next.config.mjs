/** @type {import('next').NextConfig} */
const nextConfig = {
  // 카카오톡·네이버 등 어떤 앱이 주소를 읽어 가도 글 제목·사진 정보가 항상 <head>에 들어 있게 합니다.
  htmlLimitedBots: /.*/,
  // 강의·컨설팅, 저서·미디어, 문의 페이지는 양성길대표(/profile) 페이지로 통합됨 — 기존 링크·검색 노출 유지용 영구 이동
  async redirects() {
    return [
      { source: '/lecture', destination: '/profile#lecture', permanent: true },
      { source: '/media', destination: '/profile#media', permanent: true },
      { source: '/contact', destination: '/profile#contact', permanent: true },
    ]
  },
};

export default nextConfig;
