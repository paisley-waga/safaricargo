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
          backgroundColor: "#0B1F3A",
          color: "#FFFFFF",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: 28, fontWeight: 700, color: "#F97316" }}>
          <span>SAFARICARGO · DEMO</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
            Goods delivered across East Africa
          </div>
          <div style={{ fontSize: 28, color: "#CBD5E1" }}>
            Full Truckload · Less-Than-Truckload · Cross-Border Customs Support
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#94A3B8" }}>
          Nairobi, Kenya · Regional Freight Operations Prototype
        </div>
      </div>
    ),
    { ...size }
  );
}
