import Link from "next/link";

export const metadata = { title: "Privacidade — Ace", robots: { index: true, follow: true } };

export default function PrivacidadePage() {
  return (
    <main className="a-main" style={{ maxWidth: 760 }}>
      <h1>Política de privacidade</h1>
      <p className="a-muted">Em linguagem simples, como manda a LGPD (Lei 13.709/2018).</p>

      <section className="a-card a-stack">
        <h2>Quais dados guardamos</h2>
        <ul>
          <li>
            <strong>Quem entra na área do cliente:</strong> nome, e-mail e telefone.
          </li>
          <li>
            <strong>Da sua empresa:</strong> nome, segmento, Instagram, link do Google e WhatsApp.
          </li>
          <li>
            <strong>Do contrato:</strong> plano, valor combinado, datas, faturas e o arquivo do contrato.
          </li>
          <li>
            <strong>Do formulário de briefing do site:</strong> as respostas que você preenche para a gente entender seu negócio.
          </li>
          <li>
            <strong>Das ferramentas grátis (Raio-X e Kit de avaliações):</strong> nome, e-mail e WhatsApp do cadastro; nome, segmento, Instagram, link do Google e WhatsApp do seu negócio; as suas respostas do questionário e a nota calculada; e o link do Google usado no QR code. Também guardamos a data e a versão deste texto que você aceitou.
          </li>
          <li>
            <strong>Para evitar abuso:</strong> um código irreversível (hash) do seu IP e do seu e-mail, usado só para limitar tentativas em excesso. Não guardamos o IP em si. A verificação “não sou um robô” é feita pela Cloudflare (Turnstile).
          </li>
        </ul>

        <h2>Para que usamos</h2>
        <p>
          Só para prestar o serviço contratado: mostrar seu plano e pagamentos, falar com você e atender seus pedidos. Não vendemos seus dados e não
          usamos para propaganda de terceiros.
        </p>

        <h2>Como você entra</h2>
        <p>
          Você entra com e-mail e senha. Guardamos a senha apenas de forma criptografada (ninguém, nem a Ace, consegue lê-la) e enviamos um link ao seu e-mail para criar ou trocar a senha. Guardamos um cookie de sessão apenas para manter você conectado neste aparelho.
        </p>

        <h2>Com quem compartilhamos</h2>
        <p>
          Apenas com serviços necessários para o sistema funcionar: hospedagem (Vercel), banco de dados (Neon), envio de e-mail (Resend) e verificação anti-robô (Cloudflare).
          Cada empresa cliente só enxerga os próprios dados.
        </p>

        <h2>Por quanto tempo</h2>
        <p>Enquanto durar o contrato e pelo prazo exigido por lei para registros financeiros. Depois, apagamos ou anonimizamos.</p>

        <h2>Seus direitos</h2>
        <p>
          Você pode pedir a qualquer momento: ver, corrigir ou apagar seus dados, ou saber com quem compartilhamos. É só falar com a gente em{" "}
          <strong>[DEFINIR e-mail de contato para privacidade]</strong>.
        </p>

        <p className="a-hint">Responsável: Ace — [DEFINIR razão social e CNPJ].</p>
        <Link href="/entrar">← Voltar para a entrada</Link>
      </section>
    </main>
  );
}
