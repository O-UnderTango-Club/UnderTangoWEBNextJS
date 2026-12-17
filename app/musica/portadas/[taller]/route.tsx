import { ImageResponse } from "next/og";

export const runtime = "edge";

const ink = "#27463c";
const paper = "#fbf5e9";

export async function GET(_request: Request, { params }: { params: { taller: string } }) {
  const composition = params.taller === "componer-v1";
  if (!composition && params.taller !== "piano-v1") return new Response("No encontrada", { status: 404 });
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: paper, color: ink, padding: "60px 62px", position: "relative", alignItems: "center", fontFamily: "sans-serif" }}>
      <div style={{ position: "absolute", width: 420, height: 420, borderRadius: 210, background: "#e5eee3", right: -110, top: -100, display: "flex" }} />
      <div style={{ position: "absolute", width: 420, height: 420, borderRadius: 210, background: "#f6dfbc", right: -95, bottom: -198, display: "flex" }} />
      <div style={{ display: "flex", flexDirection: "column", width: 710, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 25, color: "#3a6150", marginBottom: 23 }}>
          <div style={{ width: 15, height: 15, display: "flex", background: "#6a967b", borderRadius: 8, marginRight: 12 }} />
          Taller gratuito de música
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 700, lineHeight: 1.03, letterSpacing: -2.5 }}>
          <span>{composition ? "Componé tu" : "Aprendé a leer"}</span>
          <span>{composition ? "primera canción" : "partituras"}</span>
        </div>
        <div style={{ display: "flex", fontSize: 31, marginTop: 24, color: "#4a6557" }}>
          {composition ? "Sin instrumentos. A tu ritmo." : "Desde cero. A tu ritmo."}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 43, fontSize: 26 }}>
          <span style={{ fontWeight: 700 }}>Con Pablo Cieslik</span>
          <span style={{ fontSize: 20, marginTop: 6, color: "#65786b" }}>Ø UnderTango Club</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 355, height: 365, borderRadius: 36, background: "#fffdf7", border: "3px solid #e1dfce", padding: "30px 31px", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ display: "flex", width: 66, height: 9, borderRadius: 5, background: "#dfbd84", position: "absolute", top: 19, left: 145 }} />
        {composition ? (
          <div style={{ display: "flex", flexDirection: "column", width: "100%", gap: 13 }}>
            {[["Do", "Mi"], ["Sol", "Re"]].map((row, ri) => (
              <div key={ri} style={{ display: "flex", gap: 13 }}>
                {row.map((note, ni) => (
                  <div key={note} style={{ display: "flex", width: 137, height: 112, alignItems: "center", justifyContent: "center", borderRadius: 21, background: ["#cfe6d0", "#f6deb2", "#ead7ce", "#d8e7ed"][ri * 2 + ni], color: ink, fontSize: 43, fontWeight: 700 }}>{note}</div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            <div style={{ position: "relative", display: "flex", width: 268, height: 140 }}>
              {[0,1,2,3,4].map(i => <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 25 + i * 23, width: 268, height: 3, background: "#779485" }} />)}
              <div style={{ position: "absolute", left: 114, top: 61, display: "flex", width: 52, height: 32, borderRadius: 26, background: "#315b46" }} />
              <div style={{ position: "absolute", left: 161, top: 5, display: "flex", width: 5, height: 76, background: "#315b46" }} />
            </div>
            <div style={{ display: "flex", width: 256, height: 99, gap: 5, marginTop: 15 }}>
              {[0,1,2,3,4].map(i => <div key={i} style={{ display: "flex", width: 47, height: 95, background: i===2?"#cfe6d0":"#fbf5e9", border: "2px solid #d0d7c9", borderRadius: 7 }} />)}
            </div>
          </div>
        )}
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } }
  );
}
