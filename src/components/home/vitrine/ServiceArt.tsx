/** Ilustrações dos serviços, desenhadas em uma caixa de 200×120. */

import type { CSSProperties } from "react";
import type { ArtKind } from "./content";
import { Icon } from "./icons";
import s from "./Vitrine.module.css";

const INK = "#32045B";
const CRIM = "#B81435";
const VIVO = "#6115AC";
const NEVOA = "#F6F0F9";
const LILAS = "#CEB0E8";
const ROSA = "#F66F8A";
const CLARO = "#E4D6EE";
const SOMBRA = "0 12px 24px rgba(50,4,91,.12)";

const abs = (style: CSSProperties): CSSProperties => ({ position: "absolute", ...style });
const dot = (left: number, top: number, size: number, background: string): CSSProperties =>
  abs({ left, top, width: size, height: size, borderRadius: "50%", background, display: "flex", alignItems: "center", justifyContent: "center" });
const bar = (height: number, width: number | string, background: string, radius = 4): CSSProperties =>
  ({ display: "block", height, width, borderRadius: radius, background });

function Drawing({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case "social":
      return (
        <>
          <div style={abs({ left: 30, top: 18, width: 74, height: 92, borderRadius: 12, background: VIVO, transform: "rotate(-10deg)" })} />
          <div style={abs({ left: 70, top: 6, width: 74, height: 92, borderRadius: 12, background: NEVOA, boxShadow: "0 10px 20px rgba(50,4,91,.12)", transform: "rotate(6deg)", padding: 8, display: "flex", flexDirection: "column", gap: 6 })}>
            <span style={{ flex: 1, borderRadius: 6, background: LILAS }} />
            <span style={bar(6, "70%", INK, 3)} />
          </div>
          <span style={dot(132, 70, 40, CRIM)}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="#fff">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
            </svg>
          </span>
        </>
      );
    case "ads":
      return (
        <>
          {[[30, CLARO], [50, LILAS], [72, VIVO], [100, CRIM]].map(([h, c], i) => (
            <span key={i} style={abs({ left: 24 + i * 34, bottom: 8, width: 24, height: h as number, borderRadius: 6, background: c as string })} />
          ))}
          <svg viewBox="0 0 24 24" width="26" height="26" style={abs({ left: 150, top: 2 })} fill={INK}>
            <path d="M5 3l14 7-6 2-2 6z" />
          </svg>
        </>
      );
    case "marca":
      return (
        <>
          {[[18, INK], [52, CRIM], [86, LILAS]].map(([left, c]) => (
            <span key={c} style={dot(left as number, 34, 52, c as string)} />
          ))}
          <span className={s.serif} style={abs({ left: 146, top: 30, fontSize: 46, lineHeight: 1, color: INK })}>Aa</span>
        </>
      );
    case "site":
      return (
        <div style={abs({ left: 10, top: 8, width: 180, height: 104, borderRadius: 12, background: "#fff", boxShadow: SOMBRA, overflow: "hidden" })}>
          <div style={{ display: "flex", gap: 4, padding: "8px 10px", borderBottom: "1px solid #EEE6F4" }}>
            {[ROSA, LILAS, CLARO].map((c) => (
              <span key={c} style={{ width: 7, height: 7, borderRadius: "50%", background: c }} />
            ))}
          </div>
          <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 7 }}>
            <span style={bar(9, "75%", INK, 5)} />
            <span style={bar(6, "55%", LILAS, 3)} />
            <span style={{ ...bar(18, 70, CRIM, 999), marginTop: 4 }} />
          </div>
        </div>
      );
    case "sistema":
      return (
        <div style={abs({ left: 26, top: 6, width: 148, height: 108, borderRadius: 14, background: "#fff", boxShadow: SOMBRA, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 })}>
          <span style={bar(8, 60, VIVO)} />
          {[90, 70, 80].map((w, i) => {
            const done = i < 2;
            return (
              <div key={w} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 18, height: 18, borderRadius: "50%", background: done ? CRIM : "#fff", border: `1.5px solid ${CRIM}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {done && <Icon name="check" size={11} color="#fff" sw={3} />}
                </span>
                <span style={bar(7, w, done ? CLARO : INK)} />
              </div>
            );
          })}
        </div>
      );
    case "foto":
      return (
        <>
          <div style={abs({ left: 40, top: 22, width: 120, height: 84, borderRadius: 16, background: INK })} />
          <span style={abs({ left: 62, top: 12, width: 34, height: 16, borderRadius: 6, background: INK })} />
          <span style={abs({ left: 76, top: 40, width: 48, height: 48, borderRadius: "50%", background: LILAS, border: `6px solid ${VIVO}` })} />
          <span style={dot(140, 4, 40, CRIM)}>
            <Icon name="pin" size={20} color="#fff" sw={2} />
          </span>
        </>
      );
    case "impressos":
      return (
        <>
          <div style={abs({ left: 44, top: 4, width: 84, height: 110, borderRadius: 10, background: "#fff", boxShadow: SOMBRA, transform: "rotate(-4deg)", padding: 12, display: "flex", flexDirection: "column", gap: 8 })}>
            {[[70, INK], [90, LILAS], [80, LILAS], [60, LILAS], [85, LILAS]].map(([w, c], i) => (
              <span key={i} style={bar(5, `${w}%`, c as string, 3)} />
            ))}
          </div>
          <div style={abs({ left: 112, top: 56, transform: "rotate(8deg)" })}>
            <Icon name="tag" size={52} color={CRIM} />
          </div>
        </>
      );
    case "lojas":
      return (
        <>
          <div style={abs({ left: 60, top: 8 })}>
            <Icon name="bag" size={84} color={INK} sw={1.4} />
          </div>
          <span style={dot(30, 30, 22, ROSA)} />
          <span style={dot(150, 22, 28, VIVO)} />
          <span style={dot(140, 78, 34, CRIM)}>
            <Icon name="check" size={18} color="#fff" sw={2.6} />
          </span>
        </>
      );
  }
}

export function ServiceArt({ kind }: { kind: ArtKind }) {
  return (
    <div aria-hidden="true" className={s.art}>
      <div>
        <Drawing kind={kind} />
      </div>
    </div>
  );
}
