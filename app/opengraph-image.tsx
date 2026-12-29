import { ImageResponse } from "next/og";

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
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#F7F5F0",
          color: "#17191C",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "18px",
              background: "#17191C",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "999px",
                background: "#ECCB7C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 700,
                color: "#17191C",
              }}
            >
              ₹
            </div>
            <div
              style={{
                position: "absolute",
                left: "6px",
                right: "6px",
                top: "34px",
                height: "4px",
                borderRadius: "4px",
                background: "#14B8A6",
              }}
            />
          </div>
          <div style={{ fontSize: "40px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            PaisaPilot
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "920px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            See where your money really goes.
          </div>
          <div style={{ fontSize: "28px", color: "#5C626E", lineHeight: 1.4 }}>
            X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E5E0D5",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#5C626E",
          }}
        >
          <span>Every rupee reconciled · Powered by Sarvam AI</span>
          <span style={{ color: "#115E59", fontWeight: 600 }}>Educational tool, not financial advice</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
