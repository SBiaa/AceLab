import type { CSSProperties, ReactNode } from "react";

/**
 * Entrada da primeira dobra feita só com CSS (classe global `hero-in`, em globals.css).
 * Diferente do Reveal/FadeUp, não depende do JS hidratar: o conteúdo aparece no primeiro paint.
 * `i` escalona a entrada em passos de 70ms.
 */
export function HeroIn({
  children,
  i = 0,
  className,
  style,
}: {
  children: ReactNode;
  i?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className ? `hero-in ${className}` : "hero-in"} style={{ "--i": i, ...style } as CSSProperties}>
      {children}
    </div>
  );
}
