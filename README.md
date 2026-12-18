# Ace — site e Área do Cliente

Next.js 16 (App Router) + Postgres (Neon) + Drizzle + Auth.js (login por e-mail e senha).

- Site institucional: `/`, `/google`, `/comecar`, …
- **Área do cliente:** `/cliente` (Início, Aprovar posts, Postagens, Campanhas, Metas, Relatório, Linha do tempo, Pedidos, Arquivos, Meu plano, Financeiro)
- **Área aberta:** `/raio-x` (público), `/entrar/cadastro` e `/lead` (Raio-X e Kit de avaliações)
- **Painel admin:** `/admin` (Resumo, Aprovações, Pedidos, Leads, Empresas, Planos, Posts, Rotina semanal, Campanhas, Indicadores, Metas, Arquivos, Entregas, Faturas)
- Login com e-mail e senha: `/entrar` (criar/trocar senha: `/entrar/esqueci`) · Privacidade (LGPD): `/privacidade`

> Este projeto usa Next.js 16 (`middleware` virou `proxy`). Antes de mexer em APIs do Next, leia `node_modules/next/dist/docs/`.

## Como rodar

```bash
npm install
cp .env.example .env.local   # preencha (veja abaixo)
npm run db:migrate           # aplica as migrações no banco do DATABASE_URL
npm run db:seed              # 3 planos + empresa de teste (só em dev!)
npm run dev
```

### Variáveis de ambiente (`.env.example`)

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Banco Neon. **Local: branch `dev`.** Produção: variável da Vercel (branch `main`). |
| `TEST_DATABASE_URL` | Branch `test` do Neon, usado só por `npm test`. |
| `AUTH_SECRET` | Segredo do Auth.js. Gere com `npx auth secret`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envio do link para criar/redefinir a senha (convite, Raio-X, “esqueci minha senha”). **Sem a chave, em dev o link aparece no terminal do `npm run dev`.** Em produção, sem a chave o envio falha de propósito. |
| `ADMIN_EMAIL`, `ADMIN_NOME`, `ADMIN_SENHA` | Usados por `npm run admin:criar` (`ADMIN_SENHA` é opcional e define a senha na hora). `ADMIN_EMAIL` também recebe o aviso quando o cliente aprova ou pede ajuste (precisa de `RESEND_API_KEY`/`EMAIL_FROM`; sem isso o contador no painel já avisa). |
| `PIX_CHAVE`, `PIX_NOME_RECEBEDOR`, `PIX_CIDADE` | Geram o “PIX copia e cola” das faturas. Se vazios, a fatura nasce sem PIX e você cola o código à mão (Editar fatura). |
| `BLOB_READ_WRITE_TOKEN` | Upload de print/mídia dos posts (Vercel Blob). Sem ele, cole o link da imagem no campo de URL. Crie o Blob store no painel da Vercel (Storage) e copie o token. |
| `META_TOKEN_KEY` | Chave (32 bytes em base64, `openssl rand -base64 32`) que cifra os tokens do Instagram no banco. Sem ela, conectar/sincronizar falha de propósito. `META_GRAPH_VERSION` é opcional (padrão `v27.0`). |
| `NEXT_PUBLIC_WHATSAPP_ACE` | Número do botão “Quero adicionar” (só dígitos, com DDI). |
| `AUTH_URL` | Normalmente **não definir** (usa o host da requisição). |

Na Vercel, cadastre as mesmas variáveis (Production) — `DATABASE_URL` apontando para o branch `main` — e rode as migrações em produção uma vez:

```bash
MIGRATE_DATABASE_URL="<url do branch main>" npm run db:migrate
```

## Como criar o admin

```bash
ADMIN_EMAIL=voce@exemplo.com ADMIN_NOME="Bia" ADMIN_SENHA='uma senha boa 123' npm run admin:criar
```

Depois entre em `/entrar` com esse e-mail e essa senha. O comando também promove um usuário já existente. Sem `ADMIN_SENHA`, use **Esqueci minha senha** em `/entrar`. Para definir ou trocar a senha de qualquer usuário pelo terminal: `EMAIL=... SENHA='...' npm run senha:definir`.

## Como convidar um cliente

1. `/admin/empresas` → crie a empresa (ou abra uma existente).
2. Em **Usuários com acesso**, informe nome e e-mail → **Convidar por e-mail**. O cliente recebe um link para escolher a senha (vale 24 horas, uso único; ele pode pedir outro em **Esqueci minha senha**). Depois entra com e-mail e senha.
3. Em **Assinaturas**, crie a assinatura (plano ou acordo personalizado, valor, condição especial, link do contrato e extras).
4. No **Resumo**, clique em **Gerar faturas do mês** (pode repetir sem duplicar) e, quando o PIX cair, **Marcar como paga** em `/admin/faturas`.

Só e-mails cadastrados recebem link. Quem não existe recebe a mesma tela de “olhe seu e-mail”. Senhas ficam só como hash (scrypt) e o login tem limite de tentativas por e-mail e por IP.

## Rotina semanal (Fase 2)

1. Cadastre os posts em **Posts** (print/mídia, legenda, datas, link, campanha) e marque **Publicado** com a data.
2. Uma vez por semana abra **Rotina semanal**: todos os posts publicados do mês, de todos os clientes, com as métricas editáveis. Posts sem atualização há mais de 7 dias aparecem primeiro, com borda vermelha. Digite só o que mudou (ou marque “conferido”) e salve em lote. Cada salvamento cria um registro novo (histórico); o cliente vê o mais recente e a data (“Números atualizados em…”).
3. Na mesma tela atualize as **campanhas ativas** (investido, alcance, cliques, conversas, contatos). Indicadores mensais (seguidores, avaliações Google etc.) ficam em **Indicadores**.
4. O uso do plano (“Posts no feed: 9 de 12”) conta posts **publicados** no mês: post/carrossel → feed, story → stories, reels → reels, vídeo → vídeos curtos.

## Aprovação, metas e relatório (Fase 3)

- **Aprovação:** cadastre o post em **Posts** com status “Aguardando aprovação”. O cliente vê a lista por semana em **Aprovar posts** e escolhe *Aprovar* ou *Pedir ajuste* (com texto). Isso registra quem e quando (`post_comentarios`, nunca apagado). Você é avisado pelo contador “Aprovações (n)” no menu e, se configurado, por e-mail. Em **Aprovações**: *ajuste pedido* → corrija e **Reenviar para aprovação**; *aprovado* → **Marcar como agendado** (e depois publique em Posts, com a data).
- **Metas:** em **Metas** (admin) defina poucos alvos por empresa/mês (seguidores, avaliações no Google, cliques no WhatsApp, agendamentos, alcance dos posts). O realizado vem de **Indicadores** e do alcance dos posts. O cliente vê barra e uma frase (“Faltam 6 avaliações no Google pra bater a meta”).
- **Relatório mensal:** `/cliente/relatorio?mes=AAAA-MM` junta posts, uso do plano, campanhas, metas e indicadores. Botões: **Imprimir / salvar em PDF** e **Mandar o link no WhatsApp** (o cliente entra com e-mail e senha). Como admin, o comentário livre (“Um recado da Ace”) aparece para você editar na própria página.
- No plano, só os itens que saem dos posts (feed, stories, reels, vídeos curtos) têm barra de progresso; os demais (relatório, reunião, peça extra…) aparecem como “Incluso”.

## Pedidos, arquivos e linha do tempo (Fase 4)

- **Pedidos:** o cliente abre “Preciso de uma arte / Tenho uma dúvida / Outro” em **Pedidos** e vê o contador do compromisso (“Respondemos em até 24h — faltam 16h 30min”). Em **Pedidos** (admin) a fila é ordenada pelo prazo, com o contador “Pedidos (n)” no menu para quem ainda não foi respondido. Ao salvar uma resposta ou mudar o status (respondido, em andamento, concluído), o horário da primeira resposta fecha o contador; “concluído” grava a data de conclusão. Se configurado, você também recebe e-mail a cada pedido novo.
- **Arquivos da marca:** em **Arquivos** (admin) envie o arquivo (até 4 MB, precisa do `BLOB_READ_WRITE_TOKEN`) ou cole um link (Drive, Dropbox) e escolha a categoria (logo, manual, fontes, artes finais, contrato, outro). O cliente baixa em **Arquivos**. Atenção: arquivos enviados ao Blob ficam em URL pública, porém impossível de adivinhar; para material sigiloso use um link com acesso restrito.
- **Linha do tempo** (“O que a Ace fez por você”): junta posts publicados, **Entregas** manuais (cadastradas em Entregas, no admin) e pedidos concluídos, do mais recente para o mais antigo, agrupados por mês.

## Área aberta: leads, Raio-X e Kit de avaliações (Fase 5)

- **Páginas públicas:** `/raio-x` (questionário de 12 perguntas, nota de 0 a 10 e 3 prioridades) e `/entrar/cadastro` (acesso grátis). Divulgue o link `/raio-x`.
- **Fluxo:** a pessoa informa o negócio, responde e deixa nome, e-mail e WhatsApp (com aceite da privacidade). Vira **lead** e recebe um link por e-mail; o resultado só abre depois de clicar (isso confirma que o e-mail é real). Quem já está logado vê a nota direto.
- **Área do lead (`/lead`):** Raio-X anteriores e o **Kit de avaliações Google**: cola o link do perfil e recebe um cartaz imprimível (com QR code) e o PNG do QR (`/lead/kit/<id>/qr`). Lead não acessa `/cliente` nem `/admin`.
- **Admin → Leads:** lista com origem, nota do Raio-X, kits gerados, WhatsApp direto e status (*novo → contatado → virou cliente*), contador “Leads (n)” no menu e aviso por e-mail se configurado. **Virar cliente** escolhe a empresa, muda o papel para `cliente` e envia o convite: o **mesmo login** passa a ver a área do cliente. Os briefings do `/comecar` aparecem logo abaixo, só para leitura.
- **Regras do Raio-X:** ficam em `src/lib/raio-x.ts` (perguntas, pesos e textos das prioridades), versão `v1`. **É um primeiro rascunho para você revisar.** Se mudar pesos ou perguntas, aumente `VERSAO_REGRAS`; cada Raio-X guarda a versão com que foi calculado. A nota diz “com base nas suas respostas” (não é auditoria).
- **Anti-robô e abuso:** Cloudflare Turnstile + campo-isca + limite por IP e por e-mail (guardamos só hashes, tabela `limites_uso`). **Configure `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` (widget grátis em dash.cloudflare.com → Turnstile) antes de publicar:** em produção, sem a chave secreta, o cadastro público fica bloqueado de propósito. Em dev, sem chave, passa direto.
- **LGPD:** o aceite grava a data e a versão do texto (`leads.consentimento_*`); a página `/privacidade` descreve esses dados.

## Ferramentas por nível de acesso

- **Níveis** (calculados, não trocam o papel): *membros* (qualquer pessoa logada), *assinantes* (membro com assinatura da plataforma ativa) e *clientes* (empresas da agência). Admin acessa tudo.
- **Admin → Ferramentas:** para cada ferramenta, marque quem pode usar e ligue/desligue. Vale na hora, sem deploy (tabela `ferramentas_acesso`; sem linha salva, vale o padrão do código).
- **Admin → Membros:** lista dos membros e das assinaturas pagas da plataforma (`assinaturas_membro`). Por enquanto a cobrança é combinada por fora e o admin ativa/encerra (campos `provedor`/`provedor_id` prontos para um gateway).
- **Criar uma ferramenta nova:** (1) adicione a entrada em `src/lib/ferramentas.ts` (chave, nome, link, ícone, níveis padrão); (2) chame `requireFerramenta("<chave>")` no topo de **toda** página e Server Action dela (`src/server/session.ts`). Quem não tem acesso cai em `/ferramentas/bloqueada`, que explica quem pode usar e leva ao WhatsApp. Recursos que podem ser cobrados à parte viram chaves próprias (ex.: `insights_relatorio`).
- Páginas públicas (Raio-X) só respeitam o liga/desliga.
- **Vitrine:** `/ferramentas` (e o início do membro) mostra as liberadas e as bloqueadas com cadeado, como convite para assinar. Na área do cliente, o item “Comunidade” do menu virou “Ferramentas” (a comunidade está lá dentro).

### Insights das redes (`/ferramentas/insights`)

- A própria pessoa cadastra as redes que acompanha (Instagram, TikTok, Facebook, YouTube, LinkedIn, Threads, Pinterest, X) e registra cada post: dia e hora, formato, tema e os números copiados dos insights do app.
- O painel mostra, por período (30/90 dias/ano) e por rede: alcance, engajamento (interações ÷ alcance), novos seguidores, gráfico por mês, melhores posts, comparação por formato, dia da semana e horário, e frases em linguagem simples (só afirma um padrão com pelo menos 2 posts de cada lado). Cálculos em `src/lib/insights.ts` (com testes).
- **Relatório** para imprimir/salvar em PDF, controlado à parte pela chave `insights_relatorio`.
- Cada pessoa só vê o que é dela, inclusive o admin (`src/server/dal-insights.ts`, teste de isolamento em `dal-insights.test.ts`).

## Instagram automático: núcleo da Fase 6

- **Admin → Conexões:** por empresa, informe o **ID da conta do Instagram** e um **token de acesso** (por ora gerado por você no Meta for Developers / Business Manager, com as permissões `instagram_basic`, `instagram_manage_insights` e `pages_read_engagement`). O sistema testa o token na Meta antes de guardar; o token fica **cifrado** (AES-256-GCM) e nunca volta para a tela.
- **Sincronizar agora:** lista os posts dos últimos 45 dias da conta, casa com os posts **publicados** pelo **link** (campo Link do post; precisa ser o endereço `instagram.com/p/…` ou `/reel/…`) e grava um registro novo em `post_metricas` com `fonte = meta`. Se nada mudou desde a última coleta, não grava de novo. Atualiza também os seguidores do mês em Indicadores.
- **O que a Meta não entrega por post** (ex.: cliques no link) herda o último valor manual da Rotina semanal. Posts sem link ou sem correspondência são contados como "sem correspondência".
- Erro de token (expirado/sem permissão) marca a conexão como “Com problema” e mostra o motivo.
- **Coleta agendada:** `vercel.json` agenda `/api/cron/meta` todo dia às 09:00 UTC (06:00 em Brasília). A rota só responde com `Authorization: Bearer <CRON_SECRET>` (a Vercel envia isso sozinha quando a variável `CRON_SECRET` existe no projeto; sem ela, recusa tudo). Sincroniza as conexões “Conectado”; uma empresa com erro não trava as outras, e conexões “Com problema” esperam um token novo em Conexões. Planos gratuitos da Vercel permitem cron diário (confirmar no seu plano).
- **Ainda não feito (próximas etapas):** stories (números só ficam 24 h), botão “Conectar meu Instagram” para o cliente (OAuth, exige App Review), indicação de fonte (“automático”) na Rotina semanal, campanhas/anúncios.
- Nomes de métricas conferidos na documentação da Meta em 19/11/2026 (Graph API v27.0); a Meta troca isso com frequência, por isso a leitura ignora o que não conhece.

## Segurança (como o isolamento funciona)

- Toda consulta de dados de empresa passa por `src/server/dal.ts` e recebe o usuário da sessão. Cliente só lê empresas às quais está vinculado; a checagem é no servidor, não na tela.
- `/admin/*`: o layout, cada página e cada Server Action chamam `requireAdmin()`. O `src/proxy.ts` é só um filtro otimista (cookie de sessão).
- Teste de isolamento: `src/server/dal.isolamento.test.ts` (cliente A não vê nada do cliente B).
- Nenhum segredo no código; faturas “atrasadas” são derivadas (vencimento < hoje e pendente).

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` / `build` / `start` / `lint` | Next.js |
| `npm test` | Vitest (isolamento no branch `test`, PIX, formatação) |
| `npm run db:generate` | Gera migração SQL a partir de `src/db/schema.ts` (pasta `drizzle/`, versionada) |
| `npm run db:migrate` | Aplica migrações |
| `npm run db:seed` | Dados de exemplo (recusa rodar contra o branch `main`) |
| `npm run admin:criar` | Cria/promove o admin |

## Pendências marcadas `[DEFINIR]`

- E-mail de contato de privacidade e razão social/CNPJ (`/privacidade`).
- Remetente de e-mail e domínio verificado no Resend (`EMAIL_FROM`).
- Chave PIX e dados do recebedor.
- Divisão feed × stories dentro de “posts do mês” no plano No Mapa (hoje contado junto como `post_feed`).
- Chave de upload (`BLOB_READ_WRITE_TOKEN`) e criação do Blob store na Vercel.
- Condição especial real da empresa de teste (o seed usa texto de exemplo).

## Fases

1. Fundação + Meu plano + Financeiro (entregue)
2. Postagens, insights e campanhas (entregue) · 3. Aprovação, metas e relatório (entregue) · 4. **Pedidos, arquivos e linha do tempo** (entregue) · 5. **Área aberta (leads)** (entregue) · 6. Automação (API da Meta): **núcleo** ← esta entrega
