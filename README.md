# Ace — site e Área do Cliente

Next.js 16 (App Router) + Postgres (Neon) + Drizzle + Auth.js (link mágico por e-mail).

- Site institucional: `/`, `/google`, `/comecar`, …
- **Área do cliente:** `/cliente` (Início, Aprovar posts, Postagens, Campanhas, Metas, Relatório, Linha do tempo, Pedidos, Arquivos, Meu plano, Financeiro)
- **Painel admin:** `/admin` (Resumo, Aprovações, Pedidos, Empresas, Planos, Posts, Rotina semanal, Campanhas, Indicadores, Metas, Arquivos, Entregas, Faturas)
- Entrada sem senha: `/entrar` · Privacidade (LGPD): `/privacidade`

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
| `RESEND_API_KEY`, `EMAIL_FROM` | Envio do link mágico. **Sem a chave, em dev o link aparece no terminal do `npm run dev`.** Em produção, sem a chave o login falha de propósito. |
| `ADMIN_EMAIL`, `ADMIN_NOME` | Usados por `npm run admin:criar`. `ADMIN_EMAIL` também recebe o aviso quando o cliente aprova ou pede ajuste (precisa de `RESEND_API_KEY`/`EMAIL_FROM`; sem isso o contador no painel já avisa). |
| `PIX_CHAVE`, `PIX_NOME_RECEBEDOR`, `PIX_CIDADE` | Geram o “PIX copia e cola” das faturas. Se vazios, a fatura nasce sem PIX e você cola o código à mão (Editar fatura). |
| `BLOB_READ_WRITE_TOKEN` | Upload de print/mídia dos posts (Vercel Blob). Sem ele, cole o link da imagem no campo de URL. Crie o Blob store no painel da Vercel (Storage) e copie o token. |
| `NEXT_PUBLIC_WHATSAPP_ACE` | Número do botão “Quero adicionar” (só dígitos, com DDI). |
| `AUTH_URL` | Normalmente **não definir** (usa o host da requisição). |

Na Vercel, cadastre as mesmas variáveis (Production) — `DATABASE_URL` apontando para o branch `main` — e rode as migrações em produção uma vez:

```bash
MIGRATE_DATABASE_URL="<url do branch main>" npm run db:migrate
```

## Como criar o admin

```bash
ADMIN_EMAIL=voce@exemplo.com ADMIN_NOME="Bia" npm run admin:criar
```

Depois entre em `/entrar` com esse e-mail e use o link que chegar. O comando também promove um usuário já existente.

## Como convidar um cliente

1. `/admin/empresas` → crie a empresa (ou abra uma existente).
2. Em **Usuários com acesso**, informe nome e e-mail → **Convidar por e-mail**. O cliente recebe o link de acesso (vale 15 min; ele pode pedir outro em `/entrar` a qualquer momento).
3. Em **Assinaturas**, crie a assinatura (plano ou acordo personalizado, valor, condição especial, link do contrato e extras).
4. No **Resumo**, clique em **Gerar faturas do mês** (pode repetir sem duplicar) e, quando o PIX cair, **Marcar como paga** em `/admin/faturas`.

Só e-mails cadastrados por você recebem link. Quem não existe recebe a mesma tela de “olhe seu e-mail”.

## Rotina semanal (Fase 2)

1. Cadastre os posts em **Posts** (print/mídia, legenda, datas, link, campanha) e marque **Publicado** com a data.
2. Uma vez por semana abra **Rotina semanal**: todos os posts publicados do mês, de todos os clientes, com as métricas editáveis. Posts sem atualização há mais de 7 dias aparecem primeiro, com borda vermelha. Digite só o que mudou (ou marque “conferido”) e salve em lote. Cada salvamento cria um registro novo (histórico); o cliente vê o mais recente e a data (“Números atualizados em…”).
3. Na mesma tela atualize as **campanhas ativas** (investido, alcance, cliques, conversas, contatos). Indicadores mensais (seguidores, avaliações Google etc.) ficam em **Indicadores**.
4. O uso do plano (“Posts no feed: 9 de 12”) conta posts **publicados** no mês: post/carrossel → feed, story → stories, reels → reels, vídeo → vídeos curtos.

## Aprovação, metas e relatório (Fase 3)

- **Aprovação:** cadastre o post em **Posts** com status “Aguardando aprovação”. O cliente vê a lista por semana em **Aprovar posts** e escolhe *Aprovar* ou *Pedir ajuste* (com texto). Isso registra quem e quando (`post_comentarios`, nunca apagado). Você é avisado pelo contador “Aprovações (n)” no menu e, se configurado, por e-mail. Em **Aprovações**: *ajuste pedido* → corrija e **Reenviar para aprovação**; *aprovado* → **Marcar como agendado** (e depois publique em Posts, com a data).
- **Metas:** em **Metas** (admin) defina poucos alvos por empresa/mês (seguidores, avaliações no Google, cliques no WhatsApp, agendamentos, alcance dos posts). O realizado vem de **Indicadores** e do alcance dos posts. O cliente vê barra e uma frase (“Faltam 6 avaliações no Google pra bater a meta”).
- **Relatório mensal:** `/cliente/relatorio?mes=AAAA-MM` junta posts, uso do plano, campanhas, metas e indicadores. Botões: **Imprimir / salvar em PDF** e **Mandar o link no WhatsApp** (o cliente entra com o link mágico). Como admin, o comentário livre (“Um recado da Ace”) aparece para você editar na própria página.
- No plano, só os itens que saem dos posts (feed, stories, reels, vídeos curtos) têm barra de progresso; os demais (relatório, reunião, peça extra…) aparecem como “Incluso”.

## Pedidos, arquivos e linha do tempo (Fase 4)

- **Pedidos:** o cliente abre “Preciso de uma arte / Tenho uma dúvida / Outro” em **Pedidos** e vê o contador do compromisso (“Respondemos em até 24h — faltam 16h 30min”). Em **Pedidos** (admin) a fila é ordenada pelo prazo, com o contador “Pedidos (n)” no menu para quem ainda não foi respondido. Ao salvar uma resposta ou mudar o status (respondido, em andamento, concluído), o horário da primeira resposta fecha o contador; “concluído” grava a data de conclusão. Se configurado, você também recebe e-mail a cada pedido novo.
- **Arquivos da marca:** em **Arquivos** (admin) envie o arquivo (até 4 MB, precisa do `BLOB_READ_WRITE_TOKEN`) ou cole um link (Drive, Dropbox) e escolha a categoria (logo, manual, fontes, artes finais, contrato, outro). O cliente baixa em **Arquivos**. Atenção: arquivos enviados ao Blob ficam em URL pública, porém impossível de adivinhar; para material sigiloso use um link com acesso restrito.
- **Linha do tempo** (“O que a Ace fez por você”): junta posts publicados, **Entregas** manuais (cadastradas em Entregas, no admin) e pedidos concluídos, do mais recente para o mais antigo, agrupados por mês.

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
2. Postagens, insights e campanhas (entregue) · 3. Aprovação, metas e relatório (entregue) · 4. **Pedidos, arquivos e linha do tempo** ← esta entrega · 5. Área aberta (leads) · 6. Automação (API da Meta)
