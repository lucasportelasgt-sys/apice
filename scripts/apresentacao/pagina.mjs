// Página de apresentação do Ápice (a raiz do site). Sem biblioteca: HTML e CSS puros.
// As fotos são telas com dados fictícios, feitas por e2e/apresentacao.spec.ts.
import { cores } from '../../packages/core/src/tema/tokens.ts';

export const FOTOS = [
  {
    arquivo: 'aluno-treino.jpg',
    legenda: 'O aluno vê o treino do dia, com séries, descanso e vídeo.',
  },
  {
    arquivo: 'instrutor-hoje.jpg',
    legenda: 'O professor vê quem treinou, quem faltou e quem sentiu dor.',
  },
  {
    arquivo: 'instrutor-alunos.jpg',
    legenda: 'Todos os alunos, fichas e pagamentos num lugar só.',
  },
];

const BENEFICIOS = [
  [
    'Treino montado em minutos',
    'A anamnese do aluno vira uma ficha de musculação e corrida pronta para você revisar.',
  ],
  [
    'O aluno treina pelo celular',
    'Treino do dia, timer, registro de cargas e de dor, mesmo sem internet.',
  ],
  [
    'Você acompanha de perto',
    'Painel do dia, alerta de dor no seu celular, comentários e relatório do mês.',
  ],
  [
    'Cobrança sem dor de cabeça',
    'Pix e assinatura no cartão pelo Mercado Pago, direto na sua conta.',
  ],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Link "mailto:" com assunto pronto. "" quando o e-mail não é válido. */
export function linkEmail(email) {
  const e = String(email ?? '').trim();
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e)) return '';
  const assunto = encodeURIComponent('Quero saber mais sobre o Ápice');
  return `mailto:${e}?subject=${assunto}`;
}

export function paginaInicial({ email = '' } = {}) {
  const contato = linkEmail(email);
  const endereco = contato ? String(email).trim() : '';
  const c = cores.claro;
  const e = cores.escuro;
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ápice: treino personalizado de musculação e corrida</title>
  <meta name="description" content="App para personal trainers montarem e acompanharem o treino de musculação e corrida dos alunos, com o app do aluno, alertas de dor e cobrança pelo Mercado Pago.">
  <link rel="icon" href="./aluno/icones/favicon-32.png">
  <style>
    :root { --fundo: ${c.fundo}; --sup: ${c.superficie}; --texto: ${c.texto}; --suave: ${c.textoSuave};
            --borda: ${c.borda}; --prim: ${c.primaria}; --sobre: ${c.sobrePrimaria}; --foco: ${c.foco}; }
    @media (prefers-color-scheme: dark) {
      :root { --fundo: ${e.fundo}; --sup: ${e.superficie}; --texto: ${e.texto}; --suave: ${e.textoSuave};
              --borda: ${e.borda}; --prim: ${e.primaria}; --sobre: ${e.sobrePrimaria}; --foco: ${e.foco}; }
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
           background: var(--fundo); color: var(--texto); line-height: 1.5; }
    main { max-width: 960px; margin: 0 auto; padding: 32px 16px 48px; }
    h1 { font-size: clamp(32px, 7vw, 52px); line-height: 1.1; margin: 8px 0 12px; }
    h2 { font-size: 24px; margin: 40px 0 16px; }
    h3 { font-size: 18px; margin: 0 0 6px; }
    p { margin: 0 0 12px; } .suave { color: var(--suave); }
    .marca { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 20px; }
    .marca img { width: 40px; height: 40px; border-radius: 10px; }
    .botoes { display: grid; gap: 12px; margin: 24px 0 8px; max-width: 420px; }
    .botao { display: flex; align-items: center; justify-content: center; min-height: 48px; padding: 12px 16px;
             border-radius: 12px; font-weight: 700; text-decoration: none; border: 2px solid var(--prim); }
    .botao.cheio { background: var(--prim); color: var(--sobre); }
    .botao.vazio { color: var(--texto); background: transparent; border-color: var(--borda); }
    a:focus-visible { outline: 3px solid var(--foco); outline-offset: 2px; }
    .grade { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
    .cartao { background: var(--sup); border: 1px solid var(--borda); border-radius: 16px; padding: 16px; }
    .fotos { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
    figure { margin: 0; }
    figure img { width: 100%; height: auto; border-radius: 20px; border: 1px solid var(--borda); display: block; }
    figcaption { color: var(--suave); font-size: 15px; margin-top: 8px; }
    footer { margin-top: 48px; color: var(--suave); font-size: 15px; display: flex; flex-wrap: wrap; gap: 4px 16px; }
    footer a { color: var(--texto); display: inline-flex; align-items: center; min-height: 44px; }
  </style>
</head>
<body>
  <main>
    <div class="marca"><img src="./aluno/icones/icone-192.png" alt="" width="40" height="40"> Ápice</div>
    <h1>Treino personalizado de musculação e corrida, do jeito do seu aluno.</h1>
    <p class="suave">O Ápice é o app do personal trainer: você monta, envia e acompanha o treino; o aluno treina pelo celular.</p>
    <div class="botoes">
      <a class="botao cheio" href="./aluno/">Sou aluno</a>
      <a class="botao vazio" href="./instrutor/">Sou instrutor</a>
    </div>

    <h2>Para quem</h2>
    <div class="grade">
      <div class="cartao"><h3>Personal trainer</h3><p class="suave">Que atende alunos de musculação, corrida ou os dois, na academia ou on-line.</p></div>
      <div class="cartao"><h3>Aluno</h3><p class="suave">Que quer o treino no celular, saber o que fazer hoje e ver a própria evolução.</p></div>
    </div>

    <h2>O que muda no seu dia</h2>
    <div class="grade">
      ${BENEFICIOS.map(([t, d]) => `<div class="cartao"><h3>${esc(t)}</h3><p class="suave">${esc(d)}</p></div>`).join('\n      ')}
    </div>

    <h2>Como é por dentro</h2>
    <div class="fotos">
      ${FOTOS.map((f) => `<figure><img src="./apresentacao/${f.arquivo}" alt="Tela do Ápice: ${esc(f.legenda)}" width="390" height="844" loading="lazy"><figcaption>${esc(f.legenda)}</figcaption></figure>`).join('\n      ')}
    </div>
    <p class="suave" style="margin-top:12px">Telas com dados de exemplo.</p>
${
  endereco
    ? `
    <h2>Fale comigo</h2>
    <div class="cartao">
      <p>Quer usar o Ápice com os seus alunos ou tem alguma dúvida? Mande um e-mail:</p>
      <p><strong>${esc(endereco)}</strong></p>
      <div class="botoes" style="margin-top:12px"><a class="botao cheio" href="${esc(contato)}">Enviar e-mail</a></div>
    </div>
`
    : ''
}
    <footer>
      <a href="./timer/">Timer grátis</a>
      <a href="./termos/">Termos de uso</a>
      <a href="./privacidade/">Política de privacidade</a>
      ${endereco ? `<a href="${esc(contato)}">Contato</a>` : ''}
    </footer>
  </main>
</body>
</html>
`;
}
