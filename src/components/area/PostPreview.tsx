import { Star } from "@/components/ui/Star";

const VIDEO = /\.(mp4|mov|webm)(\?|$)/i;

/** Mídia de um post: vídeo com player, imagem, ou aviso quando ainda não há prévia. */
export function PostMedia({ printUrl, midiaUrl, alt }: { printUrl: string | null; midiaUrl: string | null; alt: string }) {
  if (midiaUrl && VIDEO.test(midiaUrl)) {
    return (
      <video controls playsInline preload="metadata" poster={printUrl ?? undefined} aria-label={alt}>
        <source src={midiaUrl} />
        Seu navegador não conseguiu tocar o vídeo. <a href={midiaUrl}>Baixar o vídeo</a>.
      </video>
    );
  }
  const img = printUrl ?? midiaUrl;
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={img} alt={alt} />;
  }
  return <div className="a-phone-empty">A prévia deste post ainda está sendo preparada.</div>;
}

/** Prévia do post do jeito que vai aparecer no feed: perfil, mídia e legenda. */
export function PostPreview({
  empresa,
  printUrl,
  midiaUrl,
  legenda,
  alt,
}: {
  empresa: string;
  printUrl: string | null;
  midiaUrl: string | null;
  legenda: string | null;
  alt: string;
}) {
  const perfil = empresa.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");
  return (
    <figure className="a-phone" style={{ margin: 0 }}>
      <div className="a-phone-top">
        <span className="a-phone-av">
          <Star size={16} color="white" />
        </span>
        {perfil || empresa}
      </div>
      <div className="a-phone-media">
        <PostMedia printUrl={printUrl} midiaUrl={midiaUrl} alt={alt} />
      </div>
      {legenda && (
        <figcaption className="a-phone-cap">
          <b>{perfil || empresa}</b>
          {legenda}
        </figcaption>
      )}
    </figure>
  );
}
