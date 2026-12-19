# Guia de teste: Área do Cliente Ace (tudo que construímos)

Endereço local: **http://localhost:3001** (a porta 3000 está com outro projeto).
Todos os dados abaixo são **fictícios** e vivem só no banco de desenvolvimento.

## Personagens de teste

| Quem | E-mail | Vê |
|---|---|---|
| Você (admin) | `admin.teste@exemplo.local` | `/admin` |
| Dona da Padaria Exemplo (cliente) | `cliente.teste@exemplo.local` | `/cliente` |
| Membro grátis (lead) | `membro.teste@exemplo.local` | `/lead`, `/ferramentas` |
| Visitante novo (lead) | qualquer e-mail novo, ex. `maria.nova@exemplo.local` | `/raio-x`, `/lead` |

**Como entrar:** `/entrar` → e-mail + senha. Para os três personagens acima a senha de teste é `Teste-Ace-2026` (essas contas só existem no banco de desenvolvimento). Para um e-mail novo (lead), a senha é criada pelo link que sai no **terminal do servidor** (sem chave de e-mail, em dev). Também dá para testar **Esqueci minha senha** em `/entrar/esqueci`: o link de criar senha aparece no terminal, vale 24 h e só funciona uma vez.

**Empresa fictícia:** Padaria Exemplo (teste). Plano *Em Alta*, R$ 700,00 (condição especial `[DEFINIR]`), 5 posts publicados (um deles "automático"), uma campanha ativa, metas, pedidos, arquivos e entregas de exemplo.

---

## 1. Como cliente (`cliente.teste@exemplo.local`) — celular (390px) e computador

1. **Início:** resumo do mês, aprovações pendentes, próximos passos.
2. **Aprovar posts:** aprove um e peça ajuste em outro (escreva "trocar a foto"). Conferir que o admin vê isso (passo 2.2).
3. **Postagens:** posts publicados com números em linguagem simples (“Pessoas alcançadas”, “Vezes que foi vista”). Toque no “?” de cada número para ver a explicação. Abra o post **“Reels da fornada de sexta (teste automático)”**: alcance 3.120, vista 4.890 vezes, 212 curtidas, 64 salvamentos.
4. **Campanhas:** investido R$ 80,00 de R$ 300,00, 38 conversas no WhatsApp.
5. **Metas:** barras e frases (“Faltam 6 avaliações no Google pra bater a meta.”).
6. **Relatório:** `/cliente/relatorio`: botão *Imprimir / salvar em PDF* e *Mandar o link no WhatsApp*.
7. **Linha do tempo:** “O que a Ace fez por você” (posts, entregas, pedidos concluídos).
8. **Pedidos:** abra um (“Preciso de uma arte”) e veja o contador “Respondemos em até 24h”.
9. **Arquivos:** logo, manual da marca, etc. (links de exemplo).
10. **Meu plano:** itens incluídos e barras de uso (só feed/stories/reels/vídeos têm barra; o resto diz “Incluso”).
11. **Financeiro:** faturas, “Aguardando pagamento”, botão **PIX copia e cola** (se `PIX_*` estiver vazio, a fatura vem sem PIX).
12. **Isolamento:** tente abrir `/admin` → deve voltar para `/cliente`.

## 2. Como admin (`admin.teste@exemplo.local`)

1. **Resumo:** contadores e “Gerar faturas do mês” (pode clicar duas vezes: não duplica).
2. **Aprovações:** o que o cliente aprovou/pediu ajuste aparece aqui. *Ajuste pedido* → **Reenviar para aprovação**; *aprovado* → **Marcar como agendado**.
3. **Pedidos:** fila ordenada pelo prazo. Responda um pedido e mude o status; o contador de 24h do cliente fecha.
4. **Posts:** crie um post (tipo, legenda, data, **link do Instagram**) e marque *Publicado*.
5. **Rotina semanal** (⭐ nova indicação de fonte): posts sem atualização há mais de 7 dias ficam em destaque vermelho. O post **“Reels da fornada…”** mostra *“Números automáticos do Instagram…”*; os demais, *“Números digitados por você”*. Digite um número, salve e veja o post virar “manual”.
6. **Campanhas / Indicadores / Metas / Arquivos / Entregas / Faturas:** crie e edite; confira que aparecem no lado do cliente.
7. **Empresas:** abra a Padaria; veja usuários com acesso, assinaturas e extras.
8. **Planos:** os 3 planos e seus itens.

## 3. Instagram automático (Fase 6) — Admin → **Conexões**

A Padaria já está com uma conexão **fictícia** (`@padaria_exemplo`, token falso).

1. Veja o cartão: *Conectado*, “última sincronização: nunca”.
2. Clique **Sincronizar agora** → deve falhar com **“Token expirado ou sem permissão. Gere um novo.”** (esperado: o token é falso). O cartão passa a **“Com problema”** com o motivo.
3. Abra **Trocar o token**, informe um ID/token falso e veja a recusa (“Testar e salvar” checa na Meta antes de gravar: nada é salvo).
4. **Desconectar** apaga a conexão e o token.
5. Para o teste de verdade, conecte uma conta sua: precisa de `META_TOKEN_KEY` (já gerada no `.env.local`), do ID da conta do Instagram e de um token com `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`. Cadastre em **Posts** um post *Publicado* com link `https://www.instagram.com/p/CODIGO/` e clique em Sincronizar.
6. A coleta diária (`/api/cron/meta`) só responde com `Authorization: Bearer <CRON_SECRET>`; sem o header deve dar **401**.

## 4. Área aberta: leads e Raio-X (sem login primeiro)

1. Abra `/raio-x` em janela anônima. Preencha: *Doceria da Ana*, segmento *confeitaria*, 12 perguntas, nome *Maria Nova*, e-mail `maria.nova@exemplo.local`, WhatsApp, marque a privacidade.
2. Chega em “enviado”; o link para criar a senha sai no log do servidor. Abra, escolha uma senha: você já entra e vê a nota de 0 a 10 + 3 prioridades.
3. **`/lead`:** seus Raio-X e o **Kit de avaliações Google**: cole `https://maps.app.goo.gl/exemplo` e gere o cartaz imprimível com QR; baixe o PNG do QR.
4. Como lead, tente `/cliente` ou `/admin`: não deve entrar.
5. **Admin → Leads:** Maria aparece com nota, kit gerado e WhatsApp direto. Mude *novo → contatado* e use **Virar cliente** (escolha a Padaria): o mesmo login passa a ver `/cliente`.
6. `/privacidade`: texto de LGPD (ainda com `[DEFINIR]` no contato/CNPJ).

## 5. Ferramentas por nível e Insights

1. Entre como `membro.teste@exemplo.local`. Em `/lead` aparecem as ferramentas; abra **Insights das redes**.
2. **Minhas redes:** adicione `@loja.teste` no Instagram com `1.230` seguidores.
3. **Registrar post:** cadastre 4 posts (2 Reels à noite numa terça, 2 carrosséis de manhã numa quinta) com alcance, curtidas, salvamentos etc. Use “Registrar e adicionar outro”.
4. **Painel:** confira números, as frases (“Seus reels alcançaram … mais pessoas que seus carrosséis”, melhor dia e horário), o gráfico por mês, as tabelas e “Editar” em um post. Troque o período (30/90 dias/ano) e a rede.
5. Como admin, **Admin → Ferramentas**: em “Insights · relatório para imprimir”, desmarque *Membros*, marque *Assinantes* e salve.
6. Como membro, abra **Relatório**: deve cair na tela “exclusiva para assinantes”, com botão de WhatsApp.
7. Como admin, **Admin → Membros**: “Ativar assinatura” para o membro de teste (ex.: R$ 29,90). Como membro, o relatório abre e imprime. “Encerrar assinatura” bloqueia de novo.
8. Desligue **Comunidade** em Admin → Ferramentas: para membro e cliente ela some da vitrine e `/comunidade` cai no bloqueio; o admin continua vendo. Ligue de volta no fim.

## 6. Checagens finais

- **Celular (390px):** menu, formulários e botões grandes o bastante para o dedo.
- **Linguagem:** nenhuma tela do cliente com “engajamento”, “KPI”, “CTR”, “impressões” sem tradução.
- **Estados vazios:** crie uma empresa nova sem dados: as telas dizem “… os primeiros saem em breve ✦”.
- **Datas e moeda:** dd/mm/aaaa e R$ 1.234,56.
- **Cliente A não vê cliente B:** crie uma 2ª empresa e um 2º usuário e confira.

## O que NÃO foi testado de verdade (marque se algo estranho aparecer)

E-mail real (Resend), Cloudflare Turnstile, upload de arquivo (Vercel Blob), imprimir em PDF, link do WhatsApp, API real da Meta, cron em produção, telas em 1280px.
