"use client";

import { useState } from "react";
import Image from "next/image";
import { Lightbox } from "../ui/Lightbox";
import { Reveal, RevealGroup, RevealItem } from "../ui/Reveal";
import { conectaScreenshots } from "@/lib/conecta-data";
import styles from "./ConectaGallery.module.css";

/** Só as telas que já têm print. Sem nenhuma, a seção inteira some. */
const shots = conectaScreenshots.filter((s) => s.src);

export function ConectaGallery() {
  const [open, setOpen] = useState<number | null>(null);
  const active = open !== null ? shots[open] : null;

  if (shots.length === 0) return null;

  return (
    <div className={styles.wrap} id="telas">
      <div className="container">
        <Reveal>
          <p className={styles.eyebrow}>telas do sistema</p>
          <h2 className={styles.heading}>Um painel pra cada rotina da ONG.</h2>
          <p className={styles.sub}>
            Um panorama real de como é usar o Conecta no dia a dia — do dashboard da coordenação
            ao progresso de saúde de cada associada.
          </p>
        </Reveal>
        <RevealGroup className={styles.grid}>
          {shots.map((shot, i) => (
            <RevealItem key={shot.label}>
              <div className={styles.item} onClick={() => setOpen(i)}>
                {shot.src && (
                  <Image
                    src={shot.src}
                    alt={shot.label}
                    fill
                    sizes="(max-width: 860px) 50vw, 25vw"
                    className={styles.itemImage}
                  />
                )}
                <span className={styles.itemLabel}>{shot.label}</span>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>

      {active && (
        <Lightbox onClose={() => setOpen(null)}>
          {active.src && (
            <Image src={active.src} alt={active.label} width={800} height={1420} className={styles.lightboxImage} />
          )}
        </Lightbox>
      )}
    </div>
  );
}
