import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "GenRank Battle — 6개 AI 검색 결과 서바이벌 배틀";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRANDS = [
  { name: "GPT-6", color: "#10A37F" },
  { name: "Naver AI", color: "#03C75A" },
  { name: "Claude", color: "#D97757" },
  { name: "Gemini", color: "#2563EB" },
  { name: "Google AI", color: "#EA4335" },
  { name: "Naver Tab", color: "#7C3AED" },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          color: "#0F172A",
          borderTop: "12px solid #0F172A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            <span>GENRANK BATTLE</span>
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#475569",
              backgroundColor: "#E2E8F0",
              padding: "8px 18px",
              borderRadius: "999px",
            }}
          >
            Source: GenRank.com
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.15 }}>
            6개 AI가 싸워서 이긴 답을 채택합니다
          </div>
          <div style={{ fontSize: 28, color: "#475569", fontWeight: 600 }}>
            스웜 배틀 · 탱크 개인전 · 6개 AI 합의도·소수 의견 분석
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {BRANDS.map((b) => (
            <div
              key={b.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                backgroundColor: "#FFFFFF",
                border: "2px solid #E2E8F0",
                borderRadius: "14px",
                padding: "12px 20px",
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "999px",
                  backgroundColor: b.color,
                }}
              />
              <span>{b.name}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
