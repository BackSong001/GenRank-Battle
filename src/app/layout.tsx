import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = "https://genrank-battle.pages.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "GenRank Battle — 6개 AI 검색 결과 서바이벌 배틀",
  description:
    "모임·구매 직전 선택이 갈릴 때, GenRank.com API v2의 6개 AI 개별 검색 결과를 스웜·탱크 배틀로 겨루고 합의도·소수 의견까지 확인하는 웹 앱. Source: GenRank.com",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "GenRank Battle — 6개 AI 검색 결과 서바이벌 배틀",
    description:
      "6개 AI에게 같은 질문을 했을 때 답이 어떻게 갈리는지 실측 데이터로 보고, 물리 배틀로 최후의 1픽을 결정하세요. Source: GenRank.com",
    url: SITE_URL,
    siteName: "GenRank Battle",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GenRank Battle — 6개 AI 검색 결과 서바이벌 배틀",
    description:
      "6개 AI 검색 결과를 스웜·탱크 배틀로 겨루고 합의도·소수 의견까지 확인합니다. Source: GenRank.com",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen overflow-x-hidden antialiased">
        {children}
      </body>
    </html>
  );
}
