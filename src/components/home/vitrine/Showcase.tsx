"use client";

import { Suspense, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import { SEGMENTS, type Segment } from "./content";
import { Icon, Star, Whats } from "./icons";
import s from "./Vitrine.module.css";

const INK = "#32045B";
const CRIM = "#B81435";
const VIVO = "#6115AC";
const NEVOA = "#F6F0F9";
const LILAS = "#CEB0E8";
const ROSA = "#F66F8A";
const SUAVE = "#5B4A66";
const BG = "#F3EEF7";
const SH = "0 22px 44px rgba(50,4,91,.14)";

const TILE_BG = [CRIM, NEVOA, INK, LILAS, VIVO, NEVOA, ROSA, INK, "#E4D6EE"];
const DARK = new Set([CRIM, INK, VIVO]);

const col: CSSProperties = { display: "flex", flexDirection: "column", minWidth: 0 };
const mid: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
const card: CSSProperties = { position: "absolute", background: "#fff", boxShadow: SH };

/* As peças da colagem têm medidas fixas: uma versão pro celular (m) e outra pro desktop. */

function Phone({ seg, m }: { seg: Segment; m: boolean }) {
  const [av, avi, ic] = m ? [28, 24, 13] : [44, 38, 20];
  const [fh, fs, ti, gap] = m ? [10, 8, 16, 3] : [12, 10, 24, 4];
  const btn: CSSProperties = { padding: m ? 4 : 7, borderRadius: m ? 6 : 8, fontSize: fs, fontWeight: 600, textAlign: "center" };
  return (
    <div style={{ ...card, left: m ? 10 : 40, top: m ? 14 : 20, width: m ? 156 : 224, height: m ? 312 : 452, borderRadius: m ? 24 : 38, background: INK, padding: m ? 6 : 9, transform: "rotate(-3deg)" }}>
      <div style={{ ...col, height: "100%", borderRadius: m ? 19 : 30, background: "#fff", padding: m ? "14px 8px 8px" : "22px 14px 14px", gap: m ? 7 : 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: m ? 6 : 10 }}>
          <span style={{ ...mid, flex: "0 0 auto", width: av, height: av, borderRadius: "50%", background: `conic-gradient(${CRIM}, ${VIVO}, ${ROSA}, ${CRIM})` }}>
            <span style={{ ...mid, width: avi, height: avi, borderRadius: "50%", background: NEVOA }}>
              <Icon name={seg.icon} size={ic} color={INK} sw={1.7} />
            </span>
          </span>
          <span style={col}>
            <b style={{ fontSize: fh }}>{seg.handle}</b>
            <span style={{ fontSize: fs, color: SUAVE }}>{seg.status}</span>
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap }}>
          <span style={{ ...btn, background: INK, color: "#fff" }}>Seguir</span>
          <span style={{ ...btn, background: NEVOA }}>Mensagem</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap }}>
          {seg.feed.map((name, i) => {
            const bg = TILE_BG[i];
            const dark = DARK.has(bg);
            return (
              <span key={i} style={{ ...mid, position: "relative", overflow: "hidden", aspectRatio: "1", borderRadius: m ? 3 : 5, background: bg }}>
                {name === "star" ? (
                  <Star size={ti} color={dark ? ROSA : CRIM} />
                ) : (
                  <Icon
                    name={name}
                    size={ti + (m ? 6 : 10)}
                    color={dark ? "#fff" : INK}
                    fill={dark ? "rgba(255,255,255,.28)" : "rgba(206,176,232,.75)"}
                    sw={1.5}
                  />
                )}
                {(i === 0 || i === 4) && (
                  <svg viewBox="0 0 24 24" width={m ? 9 : 13} height={m ? 9 : 13} fill="#fff" style={{ position: "absolute", right: m ? 2 : 4, bottom: m ? 2 : 4 }}>
                    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
                  </svg>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Browser({ seg, m }: { seg: Segment; m: boolean }) {
  const dot = m ? 6 : 9;
  const bar: CSSProperties = { height: m ? 8 : 11, borderRadius: 6, background: INK };
  return (
    <div style={{ ...card, right: 0, top: m ? 10 : 0, width: m ? 176 : 300, borderRadius: m ? 14 : 20, transform: "rotate(2deg)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: m ? 4 : 6, padding: m ? "8px 10px" : "12px 14px", borderBottom: "1px solid #EEE6F4" }}>
        {[ROSA, LILAS, "#E4D6EE"].map((c) => (
          <span key={c} style={{ width: dot, height: dot, borderRadius: "50%", background: c }} />
        ))}
        <span style={{ marginLeft: m ? 4 : 8, fontSize: m ? 9 : 11, color: SUAVE }}>{seg.handle.slice(1)}.com.br</span>
      </div>
      <div style={{ padding: m ? 12 : 20, display: "flex", gap: 14, alignItems: "center", background: `linear-gradient(160deg, ${NEVOA}, #EADCF5)` }}>
        <div style={{ ...col, flex: 1, gap: m ? 6 : 8 }}>
          <span style={{ ...bar, width: "90%" }} />
          <span style={{ ...bar, width: "65%" }} />
          <span style={{ alignSelf: "flex-start", marginTop: m ? 4 : 8, padding: m ? "5px 9px" : "7px 12px", borderRadius: 999, background: CRIM, color: "#fff", fontSize: m ? 9 : 10, fontWeight: 600, whiteSpace: "nowrap" }}>
            {seg.cta}
          </span>
        </div>
        {!m && (
          <div style={{ ...mid, flex: "0 0 84px", height: 84, borderRadius: 18, background: LILAS }}>
            <Icon name={seg.icon} size={40} color={INK} sw={1.5} />
          </div>
        )}
      </div>
    </div>
  );
}

function Chat({ seg, m }: { seg: Segment; m: boolean }) {
  const bubble: CSSProperties = { maxWidth: "88%", padding: m ? "7px 10px" : "9px 12px", fontSize: m ? 11 : 12, lineHeight: 1.4 };
  return (
    <div style={{ ...card, ...col, right: m ? 0 : 10, top: m ? 162 : 250, width: m ? 196 : 290, padding: m ? 11 : 16, borderRadius: m ? 16 : 20, transform: "rotate(2deg)", gap: m ? 6 : 8 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: m ? 9 : 11, fontWeight: 600, color: SUAVE }}>
        <Whats size={m ? 14 : 16} color="#1FA855" />
        Nova mensagem
      </span>
      <span style={{ ...bubble, alignSelf: "flex-start", borderRadius: "14px 14px 14px 4px", background: BG }}>{seg.q}</span>
      <span style={{ ...bubble, alignSelf: "flex-end", borderRadius: "14px 14px 4px 14px", background: INK, color: "#fff" }}>{seg.a}</span>
    </div>
  );
}

function Stars5({ size }: { size: number }) {
  return (
    <span style={{ display: "flex", gap: 2 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size}>
          <path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z" fill={CRIM} />
        </svg>
      ))}
    </span>
  );
}

function Google({ seg, m }: { seg: Segment; m: boolean }) {
  if (m) {
    return (
      <div style={{ ...card, left: 0, top: 268, padding: "8px 12px", borderRadius: 999, transform: "rotate(-3deg)", display: "flex", alignItems: "center", gap: 8, fontSize: 10, fontWeight: 600 }}>
        <Stars5 size={11} />
        no Google
      </div>
    );
  }
  return (
    <div style={{ ...card, left: 0, top: 372, width: 230, padding: "14px 16px", borderRadius: 18, transform: "rotate(-3deg)" }}>
      <b style={{ display: "block", fontSize: 13 }}>{seg.name}</b>
      <span style={{ display: "block", margin: "6px 0" }}>
        <Stars5 size={14} />
      </span>
      <span style={{ fontSize: 11, color: SUAVE }}>{seg.cat} · aparece no Google</span>
    </div>
  );
}

function Collage({ seg, m }: { seg: Segment; m: boolean }) {
  const spark = (size: number, color: string, pos: CSSProperties) => (
    <span style={{ position: "absolute", display: "flex", ...pos }}>
      <Star size={size} color={color} />
    </span>
  );
  return (
    <div className={m ? s.collageM : s.collageD}>
      {m ? (
        <>
          {spark(18, CRIM, { left: "48%", top: -6 })}
          {spark(12, ROSA, { left: 2, top: 230 })}
        </>
      ) : (
        <>
          {spark(30, CRIM, { left: "47%", top: -8 })}
          {spark(18, VIVO, { right: 24, top: 210 })}
          {spark(22, ROSA, { left: 6, top: 300 })}
        </>
      )}
      <Browser seg={seg} m={m} />
      <Phone seg={seg} m={m} />
      <Chat seg={seg} m={m} />
      <Google seg={seg} m={m} />
    </div>
  );
}

function Tabs({ initial }: { initial: number }) {
  const [sel, setSel] = useState(initial);
  const list = useRef<HTMLDivElement>(null);
  const seg = SEGMENTS[sel];

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const n = SEGMENTS.length;
    const to =
      e.key === "ArrowRight" ? (sel + 1) % n
      : e.key === "ArrowLeft" ? (sel + n - 1) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1
      : null;
    if (to === null) return;
    e.preventDefault();
    setSel(to);
    (list.current?.children[to] as HTMLElement | undefined)?.focus();
  }

  return (
    <>
      <div className={s.tabsBlock}>
        <span id="abas-rotulo" className={s.tabsLabel}>
          Veja no seu negócio:
        </span>
        <div ref={list} role="tablist" aria-labelledby="abas-rotulo" className={s.tabs} onKeyDown={onKey}>
          {SEGMENTS.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              role="tab"
              id={`aba-${item.slug}`}
              aria-selected={sel === i}
              aria-controls="aba-painel"
              tabIndex={sel === i ? 0 : -1}
              className={s.tab}
              onClick={() => setSel(i)}
            >
              {item.tab}
            </button>
          ))}
        </div>
      </div>
      <div id="aba-painel" role="tabpanel" aria-labelledby={`aba-${seg.slug}`}>
        <div
          role="img"
          aria-label={`Exemplo para ${seg.tab}: Instagram, site, conversa no WhatsApp e avaliação no Google.`}
        >
          <div aria-hidden="true">
            <Collage seg={seg} m />
            <Collage seg={seg} m={false} />
          </div>
        </div>
      </div>
    </>
  );
}

/** Anúncio de barbearia pode apontar para /?seg=barbearia e a abertura já vem na aba certa. */
function TabsFromUrl() {
  const slug = useSearchParams().get("seg");
  const i = SEGMENTS.findIndex((item) => item.slug === slug);
  const initial = i < 0 ? 0 : i;
  return <Tabs key={initial} initial={initial} />;
}

export function Showcase() {
  return (
    <Suspense fallback={<Tabs initial={0} />}>
      <TabsFromUrl />
    </Suspense>
  );
}
