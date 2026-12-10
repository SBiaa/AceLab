import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { parseMarkdown, type Inline } from "@/lib/markdown";

function trechos(itens: Inline[]): ReactNode {
  return itens.map((n, i) => {
    switch (n.t) {
      case "texto":
        return <Fragment key={i}>{n.v}</Fragment>;
      case "quebra":
        return <br key={i} />;
      case "negrito":
        return <strong key={i}>{trechos(n.filhos)}</strong>;
      case "italico":
        return <em key={i}>{trechos(n.filhos)}</em>;
      case "codigo":
        return <code key={i}>{n.v}</code>;
      case "link":
        return n.href.startsWith("/") || n.href.startsWith("#") ? (
          <Link key={i} href={n.href}>
            {trechos(n.filhos)}
          </Link>
        ) : (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {trechos(n.filhos)}
          </a>
        );
    }
  });
}

/** Renderiza o corpo de um artigo do blog (Markdown) como elementos React. */
export function Markdown({ fonte }: { fonte: string }) {
  return (
    <>
      {parseMarkdown(fonte).map((b, i) => {
        switch (b.t) {
          case "titulo":
            return b.nivel === 2 ? <h2 key={i}>{trechos(b.filhos)}</h2> : <h3 key={i}>{trechos(b.filhos)}</h3>;
          case "paragrafo":
            return <p key={i}>{trechos(b.filhos)}</p>;
          case "citacao":
            return <blockquote key={i}>{trechos(b.filhos)}</blockquote>;
          case "divisoria":
            return <hr key={i} />;
          case "imagem":
            return (
              <figure key={i}>
                {/* eslint-disable-next-line @next/next/no-img-element -- imagens de qualquer domínio colado pelo admin */}
                <img src={b.src} alt={b.alt} loading="lazy" />
                {b.alt && <figcaption>{b.alt}</figcaption>}
              </figure>
            );
          case "lista": {
            const Tag = b.ordenada ? "ol" : "ul";
            return (
              <Tag key={i}>
                {b.itens.map((it, j) => (
                  <li key={j}>{trechos(it)}</li>
                ))}
              </Tag>
            );
          }
        }
      })}
    </>
  );
}
