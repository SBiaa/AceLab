"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ZAP_GERAL } from "./content";
import { Whats } from "./icons";
import s from "./Vitrine.module.css";

/** Menu do celular (e de telas em que os links não cabem numa linha). */
export function MobileMenu({ links }: { links: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <div ref={root} className={s.menu}>
      <button
        ref={button}
        type="button"
        className={s.menuBtn}
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h10"} />
        </svg>
      </button>
      <ul id={id} className={s.menuPanel} hidden={!open}>
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** No celular aparecem 4 serviços e o botão mostra os outros. No desktop aparecem todos. */
export function ServicesGrid({ children, total }: { children: ReactNode; total: number }) {
  const [all, setAll] = useState(false);
  const id = useId();
  return (
    <>
      <div id={id} className={s.services} data-all={all}>
        {children}
      </div>
      <button type="button" className={s.moreServices} aria-expanded={all} aria-controls={id} onClick={() => setAll((v) => !v)}>
        {all ? "Ver menos" : `Ver os ${total} serviços`}
      </button>
    </>
  );
}

/**
 * Botão de WhatsApp fixo no celular. Some onde a página já tem um botão grande de WhatsApp
 * (abertura e convite final) e no rodapé.
 */
export function FloatingWhats({ hideOn }: { hideOn: string[] }) {
  const [show, setShow] = useState(false);
  const key = hideOn.join(",");

  useEffect(() => {
    const targets = key.split(",").map((id) => document.getElementById(id)).filter((el) => el !== null);
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setShow(visible.size === 0);
    });
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);

  return (
    <a href={ZAP_GERAL} className={s.fab} data-show={show} target="_blank" rel="noopener noreferrer" aria-label="Chamar no WhatsApp">
      <span>
        <Whats size={22} color="#fff" />
      </span>
      WhatsApp
    </a>
  );
}
