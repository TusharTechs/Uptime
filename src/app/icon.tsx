import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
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
        <div style={{ width: 16, height: 16, borderRadius: 999, backgroundColor: "#e8a33d" }} />
      </div>
    ),
    size
  );
}
