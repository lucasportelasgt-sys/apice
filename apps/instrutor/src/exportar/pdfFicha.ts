/**
 * PDF A4 da ficha, igual ao do app atual (referencia/app-atual/app.js, "PDF A4 (jsPDF + autoTable)").
 * Este arquivo só é carregado quando o instrutor toca em "Gerar PDF" (import dinâmico), para o app abrir rápido.
 *
 * A coluna "Vídeo" tem um link clicável em cada exercício: o vídeo do instrutor (Biblioteca) ou uma busca no YouTube.
 */
import { jsPDF } from 'jspdf';
import { autoTable, type CellInput, type RowInput, type Styles } from 'jspdf-autotable';
import { formatarData } from '@apice/core';
import type { Plano } from '@apice/motor';
import { linkVideo, type MapaVideos } from '../dados/videos';
import { tamanhoLogo, type LogoPdf } from './identidade';
import {
  fimDaFicha,
  nomeComPar,
  resumoDias,
  textoMacrociclo,
  pausaCurta,
  textoTecnica,
  textoCadencia,
  textoSobre,
  totalSemana,
  totalTreino,
  type ExtrasLigados,
} from '../ficha/textos';

/** O PDF usa a fonte padrão (helvetica), que não tem travessão, ×, ≈ etc.: troca por equivalentes. */
export const pdfTxt = (s: unknown) =>
  String(s ?? '')
    .replace(/[–—−]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≈/g, '~')
    .replace(/→/g, '->')
    .replace(/…/g, '...')
    .replace(/×/g, 'x')
    // só o que a fonte padrão do PDF tem (Latin-1)
    .replace(/[Ā-￿]/g, '');

type Rgb = [number, number, number];
const hex2rgb = (h: string): Rgb => {
  const m = String(h).replace('#', '');
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
};

export interface OpcoesPdf {
  /** Marca do instrutor no cabeçalho e no rodapé. */
  marca: string;
  extrasOn: ExtrasLigados;
  videos: MapaVideos;
  /** Dicas de execução abaixo de cada exercício. */
  dicas: boolean;
  /** Coluna "Vídeo" com link clicável. */
  video: boolean;
  /** Nome, CREF e WhatsApp do instrutor, no rodapé. */
  assinatura?: string;
  /** Logo no canto do cabeçalho. */
  logo?: LogoPdf | null;
}

interface Condicionamento {
  titulo: string;
  nome: string;
  min: string;
  intensidade: string;
  aPartirSemana?: number;
}
interface Aerobio {
  alvo: number;
  inicial: number;
  intensidade: string;
  hiit?: { nome: string; desc: string };
  complementoTxt?: string;
}
interface Diastase {
  etapa: number;
  etapas: { n: number; nome: string; objetivo: string; criterio: string }[];
  medidas?: { acima?: number; umbigo?: number; abaixo?: number };
  tensao?: string;
}
type CelulaComLink = { content: string; url?: string; styles?: Partial<Styles> };

/** Monta o PDF da ficha. Devolve o documento (o teste confere os links; a tela baixa o arquivo). */
export function montarPdfFicha(pl: Plano, op: OpcoesPdf): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const M = 12;
  const INK: Rgb = [18, 26, 47];
  const MUT: Rgb = [86, 96, 124];
  const GRADE = {
    font: 'helvetica',
    textColor: INK,
    lineColor: [220, 225, 236] as Rgb,
    lineWidth: 0.2,
  };
  let y = 0;
  const fimTabela = () =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const novaPagSe = (h: number) => {
    if (y + h > 282) {
      doc.addPage();
      y = 14;
    }
  };

  // Cabeçalho
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 32, 'F');
  const cores = ['#D7263D', '#1B5FD1', '#E0A100', '#14935F', '#C9CED9'];
  const pesos = [3, 2.4, 1.8, 1.2, 0.6];
  const tot = pesos.reduce((a, b) => a + b, 0);
  let x = 0;
  cores.forEach((c, i) => {
    const w = (W * pesos[i]) / tot;
    doc.setFillColor(...hex2rgb(c));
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
  doc.text('Treino Personalizado', M + largMarca + 4, 12);
  if (op.logo) {
    const t = tamanhoLogo(op.logo, 40, 11);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(W - M - t.w - 2, 3, t.w + 4, t.h + 2, 1.5, 1.5, 'F');
    doc.addImage(op.logo.dataUrl, 'PNG', W - M - t.w, 4, t.w, t.h);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(pdfTxt(pl.aluno), M, 21);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    pdfTxt(
      `${pl.objetivoNome} | ${pl.nivelNome} | ${resumoDias(pl)}${pl.modalidade !== 'corrida' ? ' | ' + pl.localNome : ''}`,
    ),
    M,
    27,
  );
  doc.text(
    pdfTxt(
      `Ciclo de ${pl.semanas} semanas: ${formatarData(pl.inicio)} a ${formatarData(fimDaFicha(pl))}`,
    ),
    W - M,
    21,
    { align: 'right' },
  );
  if (pl.extras?.reavaliacao)
    doc.text(pdfTxt(`Reavaliação: ${formatarData(pl.extras.reavaliacao.data)}`), W - M, 27, {
      align: 'right',
    });
  y = 40;
  doc.setTextColor(...INK);
  if (pl.pendente) {
    doc.setFillColor(253, 236, 224);
    doc.setDrawColor(224, 112, 0);
    doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(170, 70, 0);
    doc.text(pdfTxt('INICIAR SOMENTE APÓS LIBERAÇÃO MÉDICA'), W / 2, y + 6, { align: 'center' });
    doc.setTextColor(...INK);
    y += 13;
  }
  const alertas = (pl.alertas ?? []).filter((a) => a.nivel !== 'info');
  if (alertas.length) {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.4, textColor: INK },
      body: alertas.map((a) => [
        {
          content: pdfTxt(
            a.nivel === 'bloqueio' ? 'BLOQUEIO' : a.nivel === 'liberacao' ? 'LIBERAÇÃO' : 'ATENÇÃO',
          ),
          styles: {
            fontStyle: 'bold',
            textColor: a.nivel === 'atencao' ? [150, 100, 0] : [190, 40, 55],
            cellWidth: 22,
          },
        },
        pdfTxt(a.texto),
      ]),
    });
    y = fimTabela() + 3;
  }
  if (!pl.bloqueado && pl.seguranca?.length) {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { ...GRADE, fontSize: 7.8, cellPadding: 1.4 },
      headStyles: { fillColor: [160, 74, 0], textColor: 255 },
      head: [[pdfTxt('Cuidados por região'), 'O que mudou na ficha']],
      body: pl.seguranca.map((r) => [
        pdfTxt(`${r.nome}: ${r.int}/10${r.aguda ? ', recente' : ''} (${r.sevNome})`),
        pdfTxt(
          r.orientacao +
            (r.totalRemovidos
              ? ` Fora: ${r.removidos.join(', ')}${r.totalRemovidos > r.removidos.length ? ` e mais ${r.totalRemovidos - r.removidos.length}` : ''}.`
              : ''),
        ),
      ]),
      columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' } },
    });
    y = fimTabela() + 3;
  }

  if (pl.bloqueado) {
    doc.setFontSize(11);
    doc.text(pdfTxt('Ficha não gerada: siga o encaminhamento acima.'), M, y + 6);
    y += 12;
  } else {
    const par = pl.parametros ?? {};
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { ...GRADE, fontSize: 8, cellPadding: 1.6 },
      headStyles: { fillColor: [238, 241, 248], textColor: MUT, fontStyle: 'bold' },
      head: [
        (pl.modalidade === 'corrida'
          ? ['Corrida', 'Ritmos', 'Intensidades', 'Prova', 'Fases']
          : ['Volume', 'Repetições', 'Esforço', 'Pausa', 'Aeróbio']
        ).map(pdfTxt),
      ],
      body: [[par.volume, par.reps, par.esforco, par.pausa, par.aerobio].map(pdfTxt)],
    });
    y = fimTabela() + 3;
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { ...GRADE, fontSize: 8, cellPadding: 1.6, halign: 'center' },
      headStyles: { fillColor: INK, textColor: 255 },
      head: [pl.semana.map((d) => d.dia)],
      body: [
        pl.semana.map((d) =>
          pdfTxt(
            [
              d.treino ? d.treino.rotulo + ' ' + d.treino.nome : '',
              d.corrida ? (d.corrida.rotulo === 'Ae' ? '' : 'Corrida: ') + d.corrida.nome : '',
            ]
              .filter(Boolean)
              .join(' + ') || 'Descanso ativo',
          ),
        ),
      ],
      didParseCell: (h) => {
        if (h.section !== 'body') return;
        const d = pl.semana[h.column.index];
        if (d?.treino && d.treino.rotulo.length === 1) {
          h.cell.styles.fillColor = hex2rgb(d.treino.cor);
          h.cell.styles.textColor = hex2rgb(textoSobre(d.treino.cor));
          h.cell.styles.fontStyle = 'bold';
        }
      },
    });
    y = fimTabela() + 5;

    pl.sessoes.forEach((s) => {
      novaPagSe(28);
      doc.setFillColor(...hex2rgb(s.cor));
      doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, 'F');
      doc.setTextColor(...hex2rgb(textoSobre(s.cor)));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(pdfTxt(s.titulo), M + 3, y + 6.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(pdfTxt(`~${s.minutos} min`), W - M - 3, y + 6.2, { align: 'right' });
      doc.setTextColor(...INK);
      y += 11;
      const body: RowInput[] = [];
      const NC = op.video ? 6 : 5;
      const linhaToda = (content: string, styles: Partial<Styles>): RowInput => [
        { content: pdfTxt(content), colSpan: NC, styles },
      ];
      if (s.repeticao || s.notaFases)
        body.push(
          linhaToda([s.repeticao, s.notaFases].filter(Boolean).join(' '), {
            fontSize: 7.5,
            fontStyle: 'bold',
            fillColor: [238, 241, 248],
          }),
        );
      if (s.aquecimento?.length)
        body.push(
          linhaToda('Aquecimento (8 min): ' + s.aquecimento.join('; '), {
            fontSize: 7.5,
            textColor: [120, 85, 0],
            fillColor: [253, 246, 226],
          }),
        );
      (s.blocos ?? []).forEach((b) => {
        const aPartir = Number(b.aPartirSemana) || 0;
        body.push(
          linhaToda(b.titulo + (aPartir > 1 ? ` (a partir da semana ${aPartir})` : ''), {
            fontStyle: 'bold',
            fillColor: [238, 241, 248],
          }),
        );
        b.itens.forEach((it, i) => {
          const lin: CellInput[] = [
            String(i + 1),
            pdfTxt(nomeComPar(b, i)),
            pdfTxt(`${it.series} x ${it.reps}` + (it.cadencia ? `\n${textoCadencia(it)}` : '')),
            pdfTxt(
              it.esforco +
                (it.kg ? ` | ~${it.pct}% (${String(it.kg).replace('.', ',')} kg)` : '') +
                (it.tecnica ? ` | ${textoTecnica(it)}` : ''),
            ),
            b.tipo === 'circuito' ? '20 s' : pdfTxt(pausaCurta(b, i)),
          ];
          if (op.video) {
            const v = linkVideo(op.videos, it.id, it.nome);
            const cel: CelulaComLink = {
              content: pdfTxt(v.meu ? 'Meu vídeo' : 'Ver vídeo'),
              url: v.url,
              styles: { textColor: [27, 95, 209], fontStyle: 'bold', halign: 'center' },
            };
            lin.push(cel);
          }
          body.push(lin);
          const sub = (content: string, styles: Partial<Styles>): RowInput => [
            '',
            { content: pdfTxt(content), colSpan: NC - 1, styles },
          ];
          if (it.cuidado)
            body.push(
              sub('Cuidado: ' + it.cuidado, {
                fontSize: 7,
                textColor: [160, 74, 0],
                fontStyle: 'bold',
                cellPadding: { top: 0.4, bottom: 1.2, left: 1.6, right: 1.6 },
              }),
            );
          if (op.dicas && it.dica)
            body.push(
              sub(it.dica, {
                fontSize: 7,
                textColor: MUT,
                fontStyle: 'italic',
                cellPadding: { top: 0.4, bottom: 1.4, left: 1.6, right: 1.6 },
              }),
            );
        });
      });
      if (s.cardio) {
        const aPartir = Number((s.cardio as { aPartirSemana?: number }).aPartirSemana) || 0;
        body.push(
          linhaToda(
            `${s.cardio.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'} no fim: ${s.cardio.nome} | ${s.cardio.min} | ${s.cardio.intensidade}` +
              (aPartir > 1 ? ` (a partir da semana ${aPartir})` : ''),
            { fontSize: 7.5, textColor: [27, 70, 160], fillColor: [232, 239, 252] },
          ),
        );
      }
      if (s.voltaCalma?.length)
        body.push(
          linhaToda('Volta à calma (5 min): ' + s.voltaCalma.join('; '), {
            fontSize: 7.5,
            textColor: MUT,
          }),
        );
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 8.5, cellPadding: 1.6, valign: 'middle' },
        headStyles: {
          fillColor: [250, 251, 253],
          textColor: MUT,
          fontStyle: 'bold',
          fontSize: 7.5,
        },
        columnStyles: {
          0: { cellWidth: 7, halign: 'center' },
          2: { cellWidth: op.video ? 30 : 34, fontStyle: 'bold' },
          3: { cellWidth: op.video ? 40 : 46 },
          4: { cellWidth: op.video ? 14 : 17 },
          ...(op.video ? { 5: { cellWidth: 17 } } : {}),
        },
        head: [
          ['#', pdfTxt('Exercício'), 'Séries x Reps', pdfTxt('Esforço'), 'Pausa']
            .concat(op.video ? [pdfTxt('Vídeo')] : [])
            .map(pdfTxt),
        ],
        body,
        rowPageBreak: 'avoid',
        didDrawCell: (d) => {
          const raw = d.cell.raw as CelulaComLink | undefined;
          if (d.section === 'body' && raw && typeof raw === 'object' && raw.url)
            doc.link(d.cell.x, d.cell.y, d.cell.width, d.cell.height, { url: raw.url });
        },
      });
      y = fimTabela() + 6;
    });

    if (pl.mobilidade) {
      novaPagSe(30);
      const diaMob = pl.semana.find((d) => d.mob)?.dia;
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 8.5, cellPadding: 1.6 },
        headStyles: { fillColor: [91, 102, 131], textColor: 255 },
        head: [
          [
            pdfTxt(
              `${pl.mobilidade.titulo} (${pl.mobilidade.duracao})${diaMob ? ' · ' + diaMob : ''}`,
            ),
            'Dose',
          ],
        ],
        body: pl.mobilidade.itens.map((m) => [pdfTxt(m.nome), pdfTxt(m.dose)]),
        rowPageBreak: 'avoid',
      });
      y = fimTabela() + 6;
    }
    if (pl.fasesForca) {
      novaPagSe(30);
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 8, cellPadding: 1.5 },
        headStyles: { fillColor: INK, textColor: 255 },
        head: [
          ['Fase da musculação', 'Semanas', 'Principais', 'Acessórios', 'RIR', 'Pausa'].map(pdfTxt),
        ],
        body: pl.fasesForca.map((f) => [
          pdfTxt(f.nome),
          `${f.de}${f.ate > f.de ? '-' + f.ate : ''}`,
          pdfTxt(f.repsP),
          pdfTxt(f.repsA),
          pdfTxt(f.rir),
          pdfTxt(f.pausa),
        ]),
        rowPageBreak: 'avoid',
      });
      y = fimTabela() + 6;
      const macro = textoMacrociclo(pl);
      if (macro) {
        novaPagSe(12);
        doc.setFontSize(8);
        doc.setTextColor(60);
        const linhas = doc.splitTextToSize(pdfTxt('Macrociclo: ' + macro), W - 2 * M);
        doc.text(linhas, M, y);
        doc.setTextColor(...INK);
        y += linhas.length * 3.6 + 4;
      }
    }
    const cond = (pl.condicionamento ?? []) as Condicionamento[];
    if (cond.length) {
      novaPagSe(20);
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 8.5, cellPadding: 1.6 },
        headStyles: { fillColor: [46, 58, 89], textColor: 255 },
        head: [['Dias de condicionamento', 'Modalidade', 'Duração', 'Intensidade'].map(pdfTxt)],
        body: cond.map((c) => [
          pdfTxt(c.titulo),
          pdfTxt(c.nome),
          pdfTxt(c.min),
          pdfTxt(
            c.intensidade +
              ((c.aPartirSemana ?? 0) > 1 ? ` (a partir da semana ${c.aPartirSemana})` : ''),
          ),
        ]),
      });
      y = fimTabela() + 4;
    }
    const aer = pl.aerobio as unknown as Aerobio | undefined;
    if (aer && aer.alvo != null) {
      novaPagSe(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(pdfTxt('Aeróbio da semana'), M, y + 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const aerTxt = `Meta de ${aer.alvo} min por semana, começando em ${aer.inicial} min. ${aer.intensidade}.${aer.hiit ? ' HIIT: ' + aer.hiit.nome + ': ' + aer.hiit.desc + '.' : ''} ${aer.complementoTxt || ''}`;
      const linhasA = doc.splitTextToSize(pdfTxt(aerTxt), W - 2 * M) as string[];
      doc.text(linhasA, M, y + 9);
      y += 9 + linhasA.length * 4 + 3;
    }
    const c = pl.corrida;
    if (c) {
      const TEAL: Rgb = [14, 154, 167];
      novaPagSe(20);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...TEAL);
      doc.text(
        pdfTxt(
          c.modo === 'pausado'
            ? 'Corrida pausada'
            : c.modo === 'leve'
              ? 'Corrida em ritmo leve'
              : 'Corrida periodizada',
        ),
        M,
        y + 4,
      );
      doc.setTextColor(...INK);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const alvo = c.alvo ? String(c.alvo) : '';
      const cab =
        [
          `${c.dias}x por semana`,
          c.kmSemana ? `${c.kmSemana} km por semana no início` : '',
          c.vdot ? `VDOT ${String(c.vdot).replace('.', ',')} (${c.fonte})` : '',
          alvo ? `prova-alvo: ${alvo}${c.semanaProva ? ' na semana ' + c.semanaProva : ''}` : '',
        ]
          .filter(Boolean)
          .join(' | ') +
        (c.modo !== 'completo'
          ? `. ${c.modo === 'pausado' ? 'Sem corrida por enquanto' : 'Só ritmo fácil'}: ${c.motivo}.`
          : '');
      const lc = doc.splitTextToSize(pdfTxt(cab), W - 2 * M) as string[];
      doc.text(lc, M, y + 9);
      y += 9 + lc.length * 4 + 1;
      if (c.ritmos.length) {
        autoTable(doc, {
          startY: y,
          margin: { left: M, right: M },
          theme: 'grid',
          styles: { ...GRADE, fontSize: 7.8, cellPadding: 1.4 },
          headStyles: { fillColor: TEAL, textColor: 255 },
          head: [['Ritmo', 'Alvo', 'Para que serve']],
          body: c.ritmos.map((r) => [pdfTxt(`${r.k} - ${r.nome}`), pdfTxt(r.ritmo), pdfTxt(r.uso)]),
          columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' }, 1: { cellWidth: 56 } },
        });
        y = fimTabela() + 2;
        if (c.previsoes.length) {
          doc.text(
            pdfTxt(
              'Previsão de provas: ' + c.previsoes.map((p) => `${p.dist} ${p.tempo}`).join(' | '),
            ),
            M,
            y + 3,
          );
          y += 6;
        }
      }
      doc.setFontSize(8.5);
      doc.text(
        pdfTxt(
          'Fases: ' +
            c.fases
              .map((f) => `${f.nome} (sem. ${f.de}${f.ate > f.de ? '-' + f.ate : ''})`)
              .join(' > '),
        ),
        M,
        y + 3,
      );
      y += 6;
      novaPagSe(30);
      const bodyS: RowInput[] = [];
      c.semanas.forEach((w) => {
        bodyS.push([
          {
            content: pdfTxt(
              `Semana ${w.semana} - ${w.faseNome}${totalSemana(w) ? ' - ' + totalSemana(w) : ''}${w.recuperacao ? ' (recuperação)' : ''}${w.nota ? '. ' + w.nota : ''}`,
            ),
            colSpan: 4,
            styles: { fontStyle: 'bold', fillColor: [230, 245, 246], textColor: [10, 90, 98] },
          },
        ]);
        (w.treinos ?? []).forEach((t) =>
          bodyS.push([
            pdfTxt(t.dia),
            pdfTxt(t.titulo),
            pdfTxt(t.partes.join('\n')),
            pdfTxt(totalTreino(t) || '-'),
          ]),
        );
      });
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 7.6, cellPadding: 1.3, valign: 'middle' },
        headStyles: { fillColor: TEAL, textColor: 255 },
        head: [['Dia', 'Treino', 'Como fazer (distância e pace)', 'Total'].map(pdfTxt)],
        body: bodyS,
        columnStyles: {
          0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' },
          1: { cellWidth: 30, fontStyle: 'bold' },
          3: { cellWidth: 26 },
        },
      });
      y = fimTabela() + 3;
      const extrasC = [...(c.limites ?? []), ...(c.notas ?? [])];
      if (extrasC.length) {
        doc.setFontSize(8);
        extrasC.forEach((t) => {
          const l = doc.splitTextToSize(pdfTxt('- ' + t), W - 2 * M - 2) as string[];
          novaPagSe(l.length * 4 + 1);
          doc.text(l, M + 1, y + 3);
          y += l.length * 4 + 0.5;
        });
        y += 3;
      }
    }
    if (pl.progressao?.length) {
      novaPagSe(30);
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M },
        theme: 'grid',
        styles: { ...GRADE, fontSize: 7.8, cellPadding: 1.4 },
        headStyles: { fillColor: INK, textColor: 255 },
        head: [['Sem.', 'Fase', 'Séries', 'Esforço (RIR)', 'Aeróbio', 'Observação'].map(pdfTxt)],
        body: pl.progressao.map((w) => [
          String(w.semana),
          pdfTxt(w.fase),
          pdfTxt(w.series),
          pdfTxt(w.rir),
          pdfTxt(w.aerobio),
          pdfTxt(w.nota),
        ]),
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 28, fontStyle: 'bold' },
          2: { cellWidth: 34 },
          3: { cellWidth: 24 },
          4: { cellWidth: 18 },
        },
      });
      y = fimTabela() + 5;
    }
  }

  const ex = pl.extras;
  const on = op.extrasOn;
  const dia = pl.diastase as Diastase | undefined;
  if (dia?.etapas && !pl.bloqueado) {
    const m = dia.medidas ?? {};
    const fd = (v: number | undefined) => (v == null ? '-' : String(v).replace('.', ','));
    novaPagSe(40);
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      theme: 'grid',
      styles: { ...GRADE, fontSize: 8, cellPadding: 1.6 },
      headStyles: { fillColor: [194, 71, 126], textColor: 255 },
      head: [[pdfTxt('Diástase'), 'Etapa', 'Objetivo']],
      body: dia.etapas.map((e) => [
        {
          content: e.n === dia.etapa ? 'ATUAL' : '',
          styles: { fontStyle: 'bold', textColor: [194, 71, 126] },
        },
        pdfTxt(e.n + '. ' + e.nome),
        pdfTxt(e.objetivo),
      ]),
      columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 46, fontStyle: 'bold' } },
    });
    y = fimTabela() + 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const dl = doc.splitTextToSize(
      pdfTxt(
        `Para avançar: ${dia.etapas[dia.etapa - 1]?.criterio ?? ''} Medida atual (dedos): acima ${fd(m.acima)}, umbigo ${fd(m.umbigo)}, abaixo ${fd(m.abaixo)}${dia.tensao ? ', linha média ' + dia.tensao : ''}. Solte o ar no esforço; se a barriga abaular, reduza a carga.`,
      ),
      W - 2 * M,
    ) as string[];
    doc.text(dl, M, y + 3);
    y += dl.length * 4 + 5;
  }
  const lista = (titulo: string, itens: string[] | undefined) => {
    if (!itens?.length) return;
    novaPagSe(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(pdfTxt(titulo), M, y + 4);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    itens.forEach((t) => {
      const l = doc.splitTextToSize(pdfTxt('- ' + t), W - 2 * M - 2) as string[];
      novaPagSe(l.length * 4 + 1);
      doc.text(l, M + 1, y + 3);
      y += l.length * 4 + 1;
    });
    y += 3;
  };
  if (on.habitos) lista('Hábitos gerais', ex?.habitos);
  if (on.alerta) lista('Sinais de alerta', ex?.alerta);
  if (on.reav && ex?.reavaliacao)
    lista('Reavaliação em ' + formatarData(ex.reavaliacao.data), ex.reavaliacao.testes);

  // Rodapé em todas as páginas
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUT);
    doc.text(
      pdfTxt(
        `${op.marca} | ${pl.modalidade === 'corrida' ? 'E fácil, M maratona, T limiar, I intervalado, R repetição' : 'RIR = repetições que ainda daria para fazer'} | Revise com o profissional responsável`,
      ),
      M,
      291,
    );
    doc.text(`${i}/${n}`, W - M, 291, { align: 'right' });
    if (op.assinatura) doc.text(pdfTxt(op.assinatura), M, 287.5);
  }
  return doc;
}
