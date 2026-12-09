import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** Senha com scrypt (nativo do Node, sem dependência extra). Formato guardado: `s1$<sal>$<hash>` em base64url. */

const TAM_CHAVE = 64;
export const SENHA_MIN = 8;
export const SENHA_MAX = 128;

function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(senha.normalize("NFKC"), sal, TAM_CHAVE, (err, chave) => (err ? reject(err) : resolve(chave)));
  });
}

export async function hashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await derivar(senha, sal);
  return `s1$${sal.toString("base64url")}$${chave.toString("base64url")}`;
}

// Hash de mentira: quem não tem senha gasta o mesmo tempo (não revela se o e-mail existe).
const SAL_FALSO = randomBytes(16);

export async function conferirSenha(senha: string, guardado: string | null | undefined): Promise<boolean> {
  const partes = guardado?.split("$");
  if (!partes || partes.length !== 3 || partes[0] !== "s1") {
    await derivar(senha, SAL_FALSO);
    return false;
  }
  const esperado = Buffer.from(partes[2], "base64url");
  const obtido = await derivar(senha, Buffer.from(partes[1], "base64url"));
  return esperado.length === obtido.length && timingSafeEqual(esperado, obtido);
}

/** Devolve a mensagem de erro (em português claro) ou null se a senha serve. */
export function validarSenha(senha: string): string | null {
  if (senha.length < SENHA_MIN) return `Use pelo menos ${SENHA_MIN} caracteres.`;
  if (senha.length > SENHA_MAX) return `Use no máximo ${SENHA_MAX} caracteres.`;
  if (!/\p{L}/u.test(senha) || !/\d/.test(senha)) return "Misture letras e números para a senha ficar mais segura.";
  return null;
}
