/**
 * Criptografia de segredos guardados no banco (token da Meta): AES-256-GCM.
 * A chave vem de META_TOKEN_KEY (32 bytes em base64; gere com `openssl rand -base64 32`). Nunca vai para o navegador.
 * Formato guardado: "v1.<iv>.<tag>.<texto>" (tudo em base64url).
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function chave(): Buffer {
  const bruto = process.env.META_TOKEN_KEY;
  if (!bruto) throw new Error("META_TOKEN_KEY não configurada (veja .env.example).");
  const k = Buffer.from(bruto, "base64");
  if (k.length !== 32) throw new Error("META_TOKEN_KEY precisa ter 32 bytes em base64.");
  return k;
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  const dados = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), dados.toString("base64url")].join(".");
}

export function decifrar(guardado: string): string {
  const [versao, iv, tag, dados] = guardado.split(".");
  if (versao !== "v1" || !iv || !tag || !dados) throw new Error("Segredo guardado em formato inválido.");
  const d = createDecipheriv("aes-256-gcm", chave(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(dados, "base64url")), d.final()]).toString("utf8");
}
