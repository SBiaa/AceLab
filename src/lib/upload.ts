import { put } from "@vercel/blob";

const PERMITIDOS = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4"];
const MAX_BYTES = 4 * 1024 * 1024; // limite de corpo da Vercel: 4,5 MB

export class UploadError extends Error {}

/**
 * Envia um arquivo para o Vercel Blob e devolve a URL pública.
 * Exige BLOB_READ_WRITE_TOKEN. Sem ele, o admin pode colar o link da mídia no campo de URL.
 * (Mídia de post já é pública no Instagram; contratos futuros devem usar acesso privado.)
 */
export async function enviarArquivo(file: File, pasta: string): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new UploadError("Upload indisponível: falta BLOB_READ_WRITE_TOKEN. Cole o link da imagem no campo de URL.");
  }
  if (!PERMITIDOS.includes(file.type)) throw new UploadError("Formato não aceito. Use PNG, JPG, WEBP, GIF ou MP4.");
  if (file.size > MAX_BYTES) throw new UploadError("Arquivo maior que 4 MB. Reduza a imagem ou cole um link.");
  const nome = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const blob = await put(`${pasta}/${Date.now()}-${nome}`, file, { access: "public", addRandomSuffix: true });
  return blob.url;
}

const EXT_MARCA = ["png", "jpg", "jpeg", "webp", "gif", "svg", "pdf", "zip", "ttf", "otf", "woff", "woff2"];

/** Arquivos da marca (logos, manual, fontes, artes finais). Mesmo limite de 4 MB; arquivos maiores: use um link. */
export async function enviarArquivoDaMarca(file: File, empresaId: string): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new UploadError("Upload indisponível: falta BLOB_READ_WRITE_TOKEN. Cole o link do arquivo no campo de URL.");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!EXT_MARCA.includes(ext)) throw new UploadError(`Formato não aceito (.${ext}). Use: ${EXT_MARCA.join(", ")}.`);
  if (file.size > MAX_BYTES) throw new UploadError("Arquivo maior que 4 MB. Suba em outro lugar e cole o link.");
  const nome = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const blob = await put(`marca/${empresaId}/${nome}`, file, { access: "public", addRandomSuffix: true });
  return blob.url;
}
