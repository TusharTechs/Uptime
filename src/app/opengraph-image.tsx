import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Tushar Agarwal — give this site a problem and watch it design a solution.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const monoRegular = await readFile(
  join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.ttf")
);
const monoSemiBold = await readFile(
  join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono/GeistMono-SemiBold.ttf")
);

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "88px",
          backgroundColor: "#0a0a0b",
          color: "#edebe6",
          fontFamily: "Geist Mono",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 30 }}>
          <div style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: "#e8a33d" }} />
          <div style={{ fontSize: 22, letterSpacing: 2, color: "#8f8d96" }}>SYSTEM: ONLINE</div>
        </div>
        <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: -1 }}>TUSHAR AGARWAL</div>
        <div style={{ fontSize: 28, color: "#8f8d96", marginTop: 22, maxWidth: 900, lineHeight: 1.4 }}>
          Give this site a problem and watch it design a solution.
        </div>
        <div style={{ fontSize: 20, color: "#5c5a62", marginTop: 44, letterSpacing: 1 }}>
          ~/self · ~/capabilities · ~/systems · ~/engine
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist Mono", data: monoRegular, weight: 400, style: "normal" },
        { name: "Geist Mono", data: monoSemiBold, weight: 600, style: "normal" },
      ],
    }
  );
}
