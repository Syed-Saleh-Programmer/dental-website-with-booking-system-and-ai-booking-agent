import { ImageResponse } from "next/og";

export const alt = "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #172554 0%, #1e3a8a 60%, #0891b2 100%)",
          color: "#ffffff",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "9999px",
              background: "#06b6d4",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            CF
          </div>
          <div style={{ fontSize: "22px", fontWeight: 600, color: "#a5f3fc" }}>
            Culver City Family Dental Center
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: "58px", fontWeight: 700, lineHeight: 1.1 }}>
            Beautiful smiles for every stage of life.
          </div>
          <div style={{ fontSize: "26px", color: "#dbeafe" }}>
            Dr. Cristiana Ferrari, DDS · General, Cosmetic & TMJ Dentistry · Culver City, CA
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#67e8f9",
          }}
        >
          <span>(310) 642-5999 · 5859 Uplander Way</span>
          <span>English · Español · Português</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
