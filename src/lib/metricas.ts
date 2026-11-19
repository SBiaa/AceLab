/** Nomes simples (sem jargão) e o "?" explicativo de cada número. */
export const METRICAS_POST = [
  { key: "alcance", label: "Pessoas alcançadas", ajuda: "Quantas pessoas diferentes viram esta publicação. Quanto mais, mais gente conheceu o seu negócio." },
  { key: "visualizacoes", label: "Vezes que foi vista", ajuda: "Quantas vezes a publicação apareceu na tela de alguém, contando quem viu mais de uma vez." },
  { key: "curtidas", label: "Curtidas", ajuda: "Pessoas que gostaram. É um sinal de que o assunto agradou." },
  { key: "comentarios", label: "Comentários", ajuda: "Pessoas que escreveram algo. Cada comentário é uma chance de conversar com um possível cliente." },
  { key: "salvamentos", label: "Salvaram", ajuda: "Pessoas que guardaram para ver depois. Quem salva costuma estar pensando em comprar." },
  { key: "compartilhamentos", label: "Enviaram pra alguém", ajuda: "Pessoas que mandaram para um amigo. É a melhor propaganda: indicação." },
  { key: "visitasPerfil", label: "Visitaram seu perfil", ajuda: "Pessoas que, depois de ver o post, foram conhecer o seu perfil." },
  { key: "cliquesLink", label: "Clicaram no link", ajuda: "Pessoas que tocaram no link (site, WhatsApp ou loja) a partir desta publicação." },
  { key: "seguidoresGanhos", label: "Novos seguidores", ajuda: "Pessoas que passaram a seguir você por causa desta publicação." },
] as const;

export type MetricaKey = (typeof METRICAS_POST)[number]["key"];

export const POST_TIPO_LABEL = { feed: "Post", carrossel: "Carrossel", reels: "Reels", story: "Story", video: "Vídeo" } as const;
export const PLATAFORMA_LABEL = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", google: "Google" } as const;
