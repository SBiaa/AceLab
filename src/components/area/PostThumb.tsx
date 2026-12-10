import Link from "next/link";
import type { Post, PostMetrica } from "@/db/schema";
import { formatNumero } from "@/lib/format";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import { Icon } from "./icons";

export function PostThumb({ post, href }: { post: Post & { metrica?: PostMetrica | null }; href: string }) {
  const src = post.printUrl ?? (post.midiaUrl && !/\.(mp4|mov|webm)(\?|$)/i.test(post.midiaUrl) ? post.midiaUrl : null);
  const alcance = post.metrica?.alcance;
  return (
    <Link
      href={href}
      className="a-thumb"
      aria-label={`${post.titulo ?? POST_TIPO_LABEL[post.tipo]}${alcance ? ` — ${formatNumero(alcance)} pessoas alcançadas` : ""} — abrir`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" />
      ) : (
        <span style={{ display: "grid", placeItems: "center", height: "100%", color: "var(--a-plum)" }}>
          <Icon name="post" size={32} />
        </span>
      )}
      <span className="a-thumb-tag">{POST_TIPO_LABEL[post.tipo]}</span>
      {alcance ? (
        <span className="a-thumb-num">
          <Icon name="olho" size={12} /> {formatNumero(alcance)}
        </span>
      ) : null}
    </Link>
  );
}
