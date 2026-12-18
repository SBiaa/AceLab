"use client";

import { MotionConfig, motion, type Variants } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";

// ease-out forte: começa rápido e assenta devagar (entradas).
const EASE = [0.23, 1, 0.32, 1] as const;
const VIEWPORT = { once: true, margin: "-80px" } as const;

type Base = { children?: ReactNode; className?: string; style?: CSSProperties };

/** Envolve a página: quem pediu menos movimento no sistema vê só o fade, sem deslocamento. */
export function MotionRoot({ children, className }: Base) {
  return (
    <MotionConfig reducedMotion="user">
      <div className={className}>{children}</div>
    </MotionConfig>
  );
}

/** Bloco que sobe e aparece quando entra na tela. */
export function FadeUp({ children, className, style, delay = 0, y = 24 }: Base & { delay?: number; y?: number }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const ITEM: Record<"up" | "left" | "pop", Variants> = {
  up: {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
  },
  left: {
    hidden: { opacity: 0, x: -16 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
  },
  pop: {
    // Nada nasce do zero: parte de 95% e assenta, sem giro.
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: EASE } },
  },
};

/** Container que revela os filhos (Item) um depois do outro. */
export function Stagger({
  children,
  className,
  style,
  stagger = 0.1,
  delay = 0,
  as = "div",
}: Base & { stagger?: number; delay?: number; as?: "div" | "ul" }) {
  const Tag = as === "ul" ? motion.ul : motion.div;
  return (
    <Tag
      className={className}
      style={style}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </Tag>
  );
}

export function Item({
  children,
  className,
  style,
  kind = "up",
  as = "div",
}: Base & { kind?: keyof typeof ITEM; as?: "div" | "li" | "span" }) {
  const Tag = as === "li" ? motion.li : as === "span" ? motion.span : motion.div;
  return (
    <Tag className={className} style={style} variants={ITEM[kind]}>
      {children}
    </Tag>
  );
}

/** A linha tracejada que liga os naipes: se desenha da esquerda pra direita. */
export function DrawLine({ className }: { className?: string }) {
  return (
    <motion.div
      className={className}
      aria-hidden="true"
      style={{ transformOrigin: "left center" }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={VIEWPORT}
      transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
    />
  );
}

/** Bloco que cresce de leve ao entrar (usado no cartão da Bia). */
export function GrowIn({ children, className, style }: Base) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, scale: 0.96, y: 24 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.6, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
