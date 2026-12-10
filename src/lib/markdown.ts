/**
 * Markdown simples para os artigos do blog. Converte o texto em blocos e trechos
 * (sem gerar HTML cru), e o componente <Markdown> monta os elementos React.
 *
 * Suporta: ## títulos, parágrafos, listas (- e 1.), > citação, --- divisória,
 * ![imagem](url), **negrito**, *itálico*, `código` e [links](url).
 */

export type Inline =
  | { t: "texto"; v: string }
  | { t: "negrito"; filhos: Inline[] }
  | { t: "italico"; filhos: Inline[] }
  | { t: "codigo"; v: string }
  | { t: "link"; href: string; filhos: Inline[] }
  | { t: "quebra" };

export type Bloco =
  | { t: "titulo"; nivel: 2 | 3; filhos: Inline[] }
  | { t: "paragrafo"; filhos: Inline[] }
  | { t: "lista"; ordenada: boolean; itens: Inline[][] }
  | { t: "citacao"; filhos: Inline[] }
  | { t: "imagem"; src: string; alt: string }
  | { t: "divisoria" };

/** Só aceita links http(s), mailto, tel e caminhos do próprio site. */
export function hrefSeguro(url: string): string | null {
  const u = url.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  if (u.startsWith("#")) return u;
  return null;
}

const RE_INLINE = /(\*\*([^*]+?)\*\*)|(`([^`]+?)`)|(\[([^\]]+?)\]\(([^)\s]+)\))|(\*([^*\s][^*]*?)\*)|(_([^_\s][^_]*?)_)/;

export function parseInline(texto: string): Inline[] {
  const out: Inline[] = [];
  const linhas = texto.split("\n");
  linhas.forEach((linha, i) => {
    if (i > 0) out.push({ t: "quebra" });
    let resto = linha;
    while (resto) {
      const m = RE_INLINE.exec(resto);
      if (!m) {
        out.push({ t: "texto", v: resto });
        break;
      }
      if (m.index > 0) out.push({ t: "texto", v: resto.slice(0, m.index) });
      if (m[1]) out.push({ t: "negrito", filhos: parseInline(m[2]) });
      else if (m[3]) out.push({ t: "codigo", v: m[4] });
      else if (m[5]) {
        const href = hrefSeguro(m[7]);
        const filhos = parseInline(m[6]);
        if (href) out.push({ t: "link", href, filhos });
        else out.push(...filhos);
      } else if (m[8]) out.push({ t: "italico", filhos: parseInline(m[9]) });
      else if (m[10]) out.push({ t: "italico", filhos: parseInline(m[11]) });
      resto = resto.slice(m.index + m[0].length);
    }
  });
  return out;
}

const RE_LISTA = /^\s*([-*]|\d+[.)])\s+/;
const RE_IMAGEM = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

export function parseMarkdown(fonte: string): Bloco[] {
  const blocos: Bloco[] = [];
  const linhas = fonte.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;

  while (i < linhas.length) {
    const linha = linhas[i];
    const limpa = linha.trim();

    if (!limpa) {
      i++;
      continue;
    }

    const titulo = /^(#{1,6})\s+(.*)$/.exec(limpa);
    if (titulo) {
      // O título do artigo já é o h1 da página: # e ## viram h2, o resto h3.
      blocos.push({ t: "titulo", nivel: titulo[1].length <= 2 ? 2 : 3, filhos: parseInline(titulo[2].trim()) });
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(limpa)) {
      blocos.push({ t: "divisoria" });
      i++;
      continue;
    }

    const img = RE_IMAGEM.exec(limpa);
    if (img) {
      const src = hrefSeguro(img[2]);
      if (src && !/^(mailto|tel):/i.test(src)) blocos.push({ t: "imagem", src, alt: img[1] });
      i++;
      continue;
    }

    if (limpa.startsWith(">")) {
      const partes: string[] = [];
      while (i < linhas.length && linhas[i].trim().startsWith(">")) {
        partes.push(linhas[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocos.push({ t: "citacao", filhos: parseInline(partes.join("\n")) });
      continue;
    }

    const lista = RE_LISTA.exec(linha);
    if (lista) {
      const ordenada = /\d/.test(lista[1]);
      const itens: string[] = [];
      while (i < linhas.length && linhas[i].trim()) {
        const m = RE_LISTA.exec(linhas[i]);
        if (m && /\d/.test(m[1]) === ordenada) itens.push(linhas[i].slice(m[0].length).trim());
        else if (m) break; // trocou o tipo de lista: começa outro bloco
        else if (itens.length) itens[itens.length - 1] += " " + linhas[i].trim(); // continuação do item
        i++;
      }
      blocos.push({ t: "lista", ordenada, itens: itens.map(parseInline) });
      continue;
    }

    // Parágrafo: junta linhas até uma linha vazia ou um bloco especial.
    const partes: string[] = [];
    while (i < linhas.length) {
      const l = linhas[i].trim();
      if (!l || /^#{1,6}\s/.test(l) || l.startsWith(">") || RE_LISTA.test(linhas[i]) || RE_IMAGEM.test(l) || /^(-{3,}|\*{3,}|_{3,})$/.test(l)) break;
      partes.push(l);
      i++;
    }
    blocos.push({ t: "paragrafo", filhos: parseInline(partes.join("\n")) });
  }

  return blocos;
}

/** Texto corrido (sem marcação), para resumo automático e tempo de leitura. */
export function textoPuro(fonte: string): string {
  return fonte
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]+/g, "")
    .replace(/^\s*([-*]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Minutos de leitura (~200 palavras por minuto), mínimo 1. */
export function tempoDeLeitura(fonte: string): number {
  const palavras = textoPuro(fonte).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

/** "Como vender mais no Google?" → "como-vender-mais-no-google" */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
