import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GenRank Battle — 6개 AI 검색 결과 서바이벌 배틀",
  description:
    "GenRank.com API의 6개 AI 개별 검색 결과를 6파전 스웜 배틀로 즐기는 홍보용 웹 게임. Source: GenRank.com",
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
