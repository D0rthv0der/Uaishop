import { ImageResponse } from "next/og";

export const alt = "UaiShop — Tratores agrícolas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 48,
          background: "#fafaf9",
        }}
      >
        <svg
          width="180"
          height="180"
          viewBox="0 0 100 100"
          fill="none"
        >
          <rect width="100" height="100" rx="22" fill="#f5f5f4" />
          <path
            d="M 35 40 C 35 15, 65 15, 65 40"
            stroke="#d6d3d1"
            strokeWidth="8"
            fill="none"
          />
          <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
          <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
          <path
            d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45"
            stroke="#84cc16"
            strokeWidth="16"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 88,
              fontWeight: 800,
              color: "#16a34a",
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            UaiShop
          </div>
          <div
            style={{
              marginTop: 16,
              fontSize: 36,
              color: "#57534e",
              fontWeight: 500,
            }}
          >
            Tratores agrícolas
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
