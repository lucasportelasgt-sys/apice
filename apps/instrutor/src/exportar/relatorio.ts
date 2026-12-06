/**
 * Relatório mensal do aluno em PDF A4 (etapa 1.17), com o mesmo visual do PDF da ficha.
 * Carregado só quando o instrutor toca em "Baixar PDF" ou "Enviar pelo WhatsApp".
 */
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import {
  formatarData,
  formatarNumero,
  tempoTexto,
  type Comparacao,
  type RelatorioMensal,
} from '@apice/core';
import { tamanhoLogo, type LogoPdf } from './identidade';
import { pdfTxt } from './pdfFicha';

type Rgb = [number, number, number];
const INK: Rgb = [18, 26, 47];
const MUT: Rgb = [86, 96, 124];
const VERDE: Rgb = [20, 147, 95];
const VERMELHO: Rgb = [215, 38, 61];
const AZUL: Rgb = [27, 95, 209];
const CORES_FAIXA: Rgb[] = [
  [215, 38, 61],
  [27, 95, 209],
  [224, 161, 0],
  [20, 147, 95],
  [201, 206, 217],
];

export interface OpcoesRelatorio {
  aluno: string;
  marca: string;
  assinatura?: string;
  logo?: LogoPdf | null;
}

const nf = (n: number, casas = 1) => formatarNumero(n, casas);

/** "-2 kg", "+4 reps", "=" */
export function diferenca(c: Pick<Comparacao, 'antes' | 'depois' | 'unidade'>): string {
  if (c.antes == null) return '';
  const d = Math.round((c.depois - c.antes) * 10) / 10;
  if (!d) return 'igual';
  return `${d > 0 ? '+' : '-'}${nf(Math.abs(d))} ${c.unidade}`;
}

/** Ritmo em segundos por km → "6:00/km" */
export const ritmoTexto = (s: number | null) => (s ? `${tempoTexto(s)}/km` : '');

export function montarPdfRelatorio(r: RelatorioMensal, op: OpcoesRelatorio): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const M = 12;
  let y = 0;
  const fimTabela = () =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const novaPagSe = (h: number) => {
    if (y + h > 280) {
      doc.addPage();
      y = 16;
    }
  };

  // Cabeçalho
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 32, 'F');
  let x = 0;
  CORES_FAIXA.forEach((c, i) => {
    const w = (W * [3, 2.4, 1.8, 1.2, 0.6][i]) / 9;
    doc.setFillColor(...c);
    doc.rect(x, 32, w + 0.2, 2, 'F');
    x += w;
  });
  const marca = pdfTxt(op.marca.toUpperCase());
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(marca, M, 12);
  const largMarca = doc.getTextWidth(marca);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Relatório mensal', M + largMarca + 4, 12);
  if (op.logo) {
    const t = tamanhoLogo(op.logo, 40, 11);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(W - M - t.w - 2, 3, t.w + 4, t.h + 2, 1.5, 1.5, 'F');
    doc.addImage(op.logo.dataUrl, 'PNG', W - M - t.w, 4, t.w, t.h);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(pdfTxt(op.aluno), M, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const titulo = r.titulo.charAt(0).toUpperCase() + r.titulo.slice(1);
  doc.text(pdfTxt(titulo), W - M, 22, { align: 'right' });
  doc.setFontSize(8);
  doc.text(pdfTxt(`Treinos contados até ${formatarData(r.contadoAte)}`), W - M, 28, {
    align: 'right',
  });
  y = 42;

  const secao = (texto: string, cor: Rgb = AZUL) => {
    novaPagSe(16);
    doc.setFillColor(...cor);
    doc.rect(M, y - 4, 1.6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...INK);
    doc.text(pdfTxt(texto), M + 4, y + 0.5);
    y += 6;
  };
  const paragrafo = (texto: string, cor: Rgb = INK) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...cor);
    const linhas = doc.splitTextToSize(pdfTxt(texto), W - 2 * M);
    novaPagSe(linhas.length * 4.6);
    doc.text(linhas, M, y + 1);
    y += linhas.length * 4.6 + 1;
  };
  const lista = (itens: string[]) => {
    for (const t of itens) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...INK);
      const linhas = doc.splitTextToSize(pdfTxt(t), W - 2 * M - 5);
      novaPagSe(linhas.length * 4.6);
      doc.text('-', M + 1, y + 1);
      doc.text(linhas, M + 5, y + 1);
      y += linhas.length * 4.6 + 0.6;
    }
    y += 1;
  };

  // Frequência: 4 quadros
  secao('Frequência', VERDE);
  const f = r.frequencia;
  const quadros: [string, string][] = [
    ['Frequência', f.pct == null ? '-' : `${f.pct}%`],
    ['Treinos feitos', `${f.feitos} de ${f.previstos}`],
    ['Dias com treino', String(f.diasTreinados)],
    ['Musc. / corrida / mob.', `${f.forca} / ${f.corrida} / ${f.mobilidade}`],
  ];
  const lq = (W - 2 * M - 9) / 4;
  quadros.forEach(([rot, val], i) => {
    const qx = M + i * (lq + 3);
    doc.setFillColor(244, 246, 250);
    doc.setDrawColor(220, 225, 236);
    doc.roundedRect(qx, y, lq, 18, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...INK);
    doc.text(pdfTxt(val), qx + lq / 2, y + 9, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUT);
    doc.text(pdfTxt(rot), qx + lq / 2, y + 15, { align: 'center' });
  });
  y += 25;

  // Medidas e testes
  secao('Medidas e testes', [224, 161, 0]);
  if (!r.medidas) paragrafo('Sem avaliação neste mês.', MUT);
  else {
    const md = r.medidas;
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.8, textColor: INK },
      headStyles: { fillColor: INK, textColor: [255, 255, 255] },
      head: [
        [
          'Medida',
          md.dataAntes ? pdfTxt(`Antes (${formatarData(md.dataAntes)})`) : 'Antes',
          pdfTxt(`Agora (${formatarData(md.data)})`),
          'Diferença',
        ],
      ],
      body: md.itens.map((c) => [
        pdfTxt(c.nome),
        c.antes == null ? '-' : pdfTxt(`${nf(c.antes)} ${c.unidade}`),
        pdfTxt(`${nf(c.depois)} ${c.unidade}`),
        pdfTxt(diferenca(c)),
      ]),
      didParseCell: (d) => {
        if (d.section !== 'body' || d.column.index !== 3) return;
        const s = md.itens[d.row.index]?.sentido;
        if (s) d.cell.styles.textColor = s > 0 ? VERDE : VERMELHO;
      },
    });
    y = fimTabela() + 7;
  }

  // Cargas
  secao('Cargas dos exercícios', VERMELHO);
  if (!r.cargas.length) paragrafo('Nenhuma carga registrada neste mês.', MUT);
  else {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.8, textColor: INK },
      headStyles: { fillColor: INK, textColor: [255, 255, 255] },
      head: [['Exercício', 'Início do mês', 'Fim do mês', 'Diferença', 'Registros']],
      body: r.cargas.map((c) => [
        pdfTxt(c.nome),
        `${nf(c.inicio)} kg`,
        `${nf(c.fim)} kg`,
        pdfTxt(diferenca({ antes: c.inicio, depois: c.fim, unidade: 'kg' })),
        String(c.pontos.length),
      ]),
    });
    y = fimTabela() + 4;
    const comGrafico = r.cargas.filter((c) => c.pontos.length >= 2).slice(0, 3);
    if (comGrafico.length) {
      novaPagSe(40);
      const lg = (W - 2 * M - 6) / 3;
      comGrafico.forEach((c, i) => graficoCarga(doc, M + i * (lg + 3), y, lg, 34, c));
      y += 40;
    }
  }

  // Corrida
  if (r.corrida) {
    secao('Corrida', [14, 154, 167]);
    const c = r.corrida;
    paragrafo(
      `${c.treinos} corrida${c.treinos === 1 ? '' : 's'} · ${nf(c.km)} km` +
        (c.tempo ? ` · ${tempoTexto(c.tempo)} no total` : '') +
        (c.ritmo ? ` · ritmo médio ${ritmoTexto(c.ritmo)}` : ''),
    );
    y += 2;
  }

  // Esforço e dores
  secao('Esforço e dores', [122, 77, 216]);
  paragrafo(
    r.pse
      ? `Esforço percebido (PSE) médio: ${nf(r.pse.media)} de 10, em ${r.pse.registros} registro${r.pse.registros === 1 ? '' : 's'} (maior: ${nf(r.pse.maximo)}).`
      : 'Sem esforço (PSE) registrado neste mês.',
  );
  if (r.dores.length)
    lista(
      r.dores.map(
        (d) =>
          `Dor em ${d.regiao}: ${d.vezes} vez${d.vezes === 1 ? '' : 'es'}, a mais forte ${nf(d.maior)}/10`,
      ),
    );
  else paragrafo('Nenhuma dor registrada.', MUT);
  y += 2;

  // Comentários
  if (r.comentarios.length) {
    secao('Comentários do professor');
    lista(r.comentarios.map((c) => `${formatarData(c.data)}: ${c.texto}`));
  }

  // Próximos passos
  secao('Próximos passos', VERDE);
  lista(r.proximos.length ? r.proximos : ['Seguir a ficha atual.']);

  // Rodapé
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUT);
    doc.text(pdfTxt(`${op.marca} | Relatório de ${r.titulo} | ${op.aluno}`), M, 291);
    doc.text(`${i}/${n}`, W - M, 291, { align: 'right' });
    if (op.assinatura) doc.text(pdfTxt(op.assinatura), M, 287.5);
  }
  return doc;
}

/** Gráfico de linha pequeno (carga por data) desenhado direto no PDF. */
function graficoCarga(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  c: RelatorioMensal['cargas'][number],
) {
  doc.setDrawColor(220, 225, 236);
  doc.setFillColor(250, 251, 253);
  doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...INK);
  doc.text(doc.splitTextToSize(pdfTxt(c.nome), w - 4)[0], x + 2, y + 4.5);
  const ys = c.pontos.map((p) => p.y);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const gx = x + 4;
  const gy = y + 8;
  const gw = w - 8;
  const gh = h - 15;
  const px = (i: number) =>
    gx + (c.pontos.length === 1 ? gw / 2 : (gw * i) / (c.pontos.length - 1));
  const py = (v: number) => (max === min ? gy + gh / 2 : gy + gh - ((v - min) / (max - min)) * gh);
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.6);
  for (let i = 1; i < c.pontos.length; i++) doc.line(px(i - 1), py(ys[i - 1]), px(i), py(ys[i]));
  doc.setFillColor(...AZUL);
  c.pontos.forEach((p, i) => doc.circle(px(i), py(p.y), 0.8, 'F'));
  doc.setLineWidth(0.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUT);
  doc.text(`${nf(ys[0])} kg`, gx, y + h - 2);
  doc.text(`${nf(ys[ys.length - 1])} kg`, gx + gw, y + h - 2, { align: 'right' });
}

/** Mensagem curta para o WhatsApp, junto com o PDF. */
export function textoRelatorio(
  r: RelatorioMensal,
  op: { aluno: string; marca: string; assinatura?: string },
): string {
  const nome = op.aluno.trim().split(/\s+/)[0] || op.aluno;
  const f = r.frequencia;
  const linhas = [
    `*${op.marca}: relatório de ${r.titulo}*`,
    `Olá, ${nome}! Segue o resumo do seu mês:`,
    '',
    f.pct != null
      ? `- Frequência: ${f.pct}% (${f.feitos} de ${f.previstos} treinos)`
      : `- Dias com treino: ${f.diasTreinados}`,
  ];
  const subiu = r.cargas.filter((c) => c.fim > c.inicio).slice(0, 3);
  if (subiu.length)
    linhas.push(
      `- Cargas que subiram: ${subiu.map((c) => `${c.nome} (${nf(c.inicio)} -> ${nf(c.fim)} kg)`).join(', ')}`,
    );
  if (r.corrida)
    linhas.push(
      `- Corrida: ${nf(r.corrida.km)} km${r.corrida.ritmo ? `, ritmo médio ${ritmoTexto(r.corrida.ritmo)}` : ''}`,
    );
  if (r.medidas) {
    const peso = r.medidas.itens.find((i) => i.nome === 'Peso');
    const cint = r.medidas.itens.find((i) => i.nome === 'Cintura');
    const m = [peso, cint]
      .filter((i): i is Comparacao => !!i && i.antes != null)
      .map((i) => `${i.nome.toLowerCase()} ${diferenca(i)}`);
    if (m.length) linhas.push(`- Medidas: ${m.join(', ')}`);
  }
  if (r.pse) linhas.push(`- Esforço médio (PSE): ${nf(r.pse.media)} de 10`);
  if (r.proximos.length) {
    linhas.push('', '*Próximos passos*');
    for (const p of r.proximos) linhas.push(`- ${p}`);
  }
  linhas.push('', 'O relatório completo está no PDF.');
  if (op.assinatura) linhas.push('', `_${op.assinatura}_`);
  return linhas.join('\n');
}
