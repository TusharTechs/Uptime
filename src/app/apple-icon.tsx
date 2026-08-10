import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0a0a0b",
        }}
      >
        <div style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: "#e8a33d" }} />
      </div>
    ),
    size
  );
}
