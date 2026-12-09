"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./portfolio.module.css";

type Naipe = "vendas" | "relacao" | "marca" | "tec";

const NAIPES: Record<Naipe, { simbolo: string; frente: string; cor: string }> = {
  vendas: { simbolo: "♠", frente: "Vendas", cor: "#32045B" },
  relacao: { simbolo: "♥", frente: "Relacionamento", cor: "#B81435" },
  marca: { simbolo: "♦", frente: "Marca", cor: "#B81435" },
  tec: { simbolo: "♣", frente: "Tecnologia", cor: "#32045B" },
};

const PROJETOS: { nome: string; naipe: Naipe; tipo: string; desc: string; fundo: string; tinta: string; img?: string; logo?: boolean; href?: string }[] = [
  { nome: "Hera", naipe: "tec", tipo: "Plataforma", desc: "Plataforma de casamento: site e sistema para o casal organizar o grande dia.", fundo: "#32045B", tinta: "#CEB0E8", img: "/google/hera.jpg", href: "https://dia-deles.vercel.app" },
  { nome: "Barbearia Adelson Cerqueira", naipe: "relacao", tipo: "Redes + Google", desc: "Gestão de redes e Google, identidade visual e sistema de agendamento em teste.", fundo: "#CEB0E8", tinta: "#32045B" },
  { nome: "Golden", naipe: "marca", tipo: "Identidade visual", desc: "Nova marca para a loja que quer virar mercado: logo, cartazes de preço e impressos.", fundo: "#F6F0F9", tinta: "#5B4A66" },
  { nome: "Conecta", naipe: "tec", tipo: "Sistema", desc: "Sistema modular de gestão para ONGs.", fundo: "#6115AC", tinta: "#FFFFFF", href: "/conecta" },
  { nome: "Alternative Space", naipe: "marca", tipo: "Marca + loja", desc: "Loja própria: marca, design system e site. [descrever resultado]", fundo: "#F6F0F9", tinta: "#5B4A66", img: "/google/alternative-space.jpg", href: "https://alternative-space.vercel.app" },
  { nome: "Mok", naipe: "tec", tipo: "Ferramenta", desc: "Gerador de mockups de canecas, brindes e produtos.", fundo: "#32045B", tinta: "#CEB0E8" },
  { nome: "Endy", naipe: "tec", tipo: "Site", desc: "Agenda digital para creches: comunicação entre escola e família.", fundo: "#CEB0E8", tinta: "#32045B", img: "/google/endy.jpg", href: "https://endy-front-git-main-biaa.vercel.app" },
  { nome: "Novo Millenium", naipe: "vendas", tipo: "Social media", desc: "Redes sociais e organização de conteúdo para os programas da ONG em Ferraz.", fundo: "#0f3245", tinta: "#FFFFFF", img: "/images/work/novo-millenium/logo-novo-millenium.png", logo: true, href: "/trabalhos/novo-millenium" },
];

const FILTROS: { id: Naipe | "todos"; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "vendas", rotulo: "♠ Vendas" },
  { id: "relacao", rotulo: "♥ Relacionamento" },
  { id: "marca", rotulo: "♦ Marca" },
  { id: "tec", rotulo: "♣ Tecnologia" },
];

export function Portfolio() {
  const [filtro, setFiltro] = useState<Naipe | "todos">("todos");
  const visiveis = PROJETOS.filter((p) => filtro === "todos" || p.naipe === filtro);

  return (
    <section id="trabalhos" className={styles.trabalhos}>
      <div className={styles.trabalhosHead}>
        <h2>Trabalhos</h2>
        <div role="group" aria-label="Filtrar por naipe" className={styles.filtros}>
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={filtro === f.id ? styles.filtroOn : styles.filtro}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.grid}>
        {visiveis.map((p) => {
          const n = NAIPES[p.naipe];
          return (
            <article key={p.nome} className={p.href ? `${styles.card} ${styles.cardLink}` : styles.card}>
              <div className={styles.thumb} style={{ background: p.fundo, color: p.tinta }}>
                {p.img ? (
                  <Image src={p.img} alt={`Projeto ${p.nome}`} fill sizes="(max-width: 1040px) 100vw, 560px"
                    className={p.logo ? styles.thumbLogo : styles.thumbImg} />
                ) : (
                  "[print / foto do projeto]"
                )}
              </div>
              <div className={styles.cardBody}>
                <div className={styles.meta}>
                  <span style={{ color: n.cor, fontSize: 16 }} aria-hidden="true">{n.simbolo}</span>
                  {n.frente} · {p.tipo}
                </div>
                <h3>{p.nome}</h3>
                <p>{p.desc}</p>
                {p.href && (
                  <a
                    href={p.href}
                    className={styles.ver}
                    {...(p.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {p.href.startsWith("http") ? "Conhecer o sistema" : "Ver projeto"} <span aria-hidden="true">→</span>
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
