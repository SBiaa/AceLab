import Link from "next/link";
import type { Post } from "@/db/schema";
import { POST_TIPO_LABEL } from "@/lib/metricas";

export function PostThumb({ post, href }: { post: Post; href: string }) {
  const src = post.printUrl ?? (post.midiaUrl && !/\.mp4(\?|$)/i.test(post.midiaUrl) ? post.midiaUrl : null);
  return (
    <Link
      href={href}
      aria-label={`${post.titulo ?? POST_TIPO_LABEL[post.tipo]} — abrir`}
      style={{ display: "block", position: "relative", aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", background: "var(--a-plum-soft)" }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      ) : (
        <span style={{ display: "grid", placeItems: "center", height: "100%", color: "var(--a-plum)", fontSize: "2rem" }}>✦</span>
      )}
      <span className="a-pill ok" style={{ position: "absolute", left: 6, bottom: 6, background: "rgba(255,255,255,.92)", color: "var(--a-plum)" }}>
        {POST_TIPO_LABEL[post.tipo]}
      </span>
    </Link>
  );
}
