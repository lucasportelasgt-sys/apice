/**
 * Calendário do ciclo em PDF (A4 deitada, um mês por folha), igual ao do app atual
 * (referencia/app-atual/app.js, "gerarCalendarioPDF"). Carregado só ao tocar em "Gerar calendário".
 *
 * Cada dia: treino com séries × repetições da fase, corrida com distância e ritmo, feriados nacionais,
 * quadrado "feito" e espaço para carga e PSE. No final, opcional: uma folha de cada treino com colunas
 * para anotar a carga de cada semana (com link do vídeo em cada exercício).
 */
import { jsPDF } from 'jspdf';
import { autoTable, type RowInput } from 'jspdf-autotable';
import { formatarData, somarDias } from '@apice/core';
import { feriados, treinoDoDia, type Plano, type TreinoDoDia } from '@apice/motor';
import { linkVideo, type MapaVideos } from '../dados/videos';
import {
  COR_FASE_FORCA,
  fimDaFicha,
  nomeComPar,
  resumoDias,
  pausaCurta,
  textoSobre,
  textoTecnica,
  textoCadencia,
  totalTreino,
} from '../ficha/textos';
import { mesesDoCiclo, repsDoItem } from './agenda';
import { tamanhoLogo, type LogoPdf } from './identidade';
import { pdfTxt } from './pdfFicha';

type Rgb = [number, number, number];
const hex2rgb = (h: string): Rgb => {
  const m = String(h).replace('#', '');
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
};

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const COR_FASE_C: Record<string, string> = {
  'Base aeróbia': '#14935F',
  Subidas: '#E0A100',
  Qualidade: '#D7263D',
  Polimento: '#1B5FD1',
  'Pós-prova': '#5B6683',
};

function corFaseDia(t: TreinoDoDia): string {
  if (t.faseForca) return COR_FASE_FORCA[t.faseForca.nome] || '#5B6683';
  if (t.deload) return '#E0A100';
  if (t.faseCorrida) {
    const k = Object.keys(COR_FASE_C).find((x) => t.faseCorrida!.startsWith(x.split(' ')[0]));
    if (k) return COR_FASE_C[k];
  }
  return '#1B5FD1';
}

export interface OpcoesCalendario {
  marca: string;
  /** Nome, CREF e WhatsApp do instrutor, no rodapé. */
  assinatura?: string;
  /** Logo no cabeçalho, antes do mês. */
  logo?: LogoPdf | null;
  videos: MapaVideos;
  /** Folhas de cada treino no final, com colunas para a carga de cada semana. */
  detalhes: boolean;
}

type CelulaComLink = { content: string; url?: string };

export function montarCalendarioPdf(pl: Plano, op: OpcoesCalendario): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = 297;
  const H = 210;
  const M = 8;
  const INK: Rgb = [18, 26, 47];
  const MUT: Rgb = [96, 104, 128];
  const LIN: Rgb = [190, 196, 208];
  const fim = fimDaFicha(pl);
  const meses = mesesDoCiclo(pl);
  const fer: Record<string, string> = Object.assign({}, ...meses.map(([y]) => feriados(y)));
  const wkW = 31;
  const dW = (W - 2 * M - wkW) / 7;
  const linhasDe = (txt: string, w: number, fs: number) => {
    doc.setFontSize(fs);
    return doc.splitTextToSize(pdfTxt(txt), w) as string[];
  };
  const marca = pdfTxt(op.marca.toUpperCase());

  meses.forEach(([y, m], pi) => {
    if (pi) doc.addPage();
    const mesTxt = `${y}-${String(m).padStart(2, '0')}`;
    // Cabeçalho
    doc.setFillColor(...INK);
    doc.rect(0, 0, W, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(marca, M, 6.5);
    const largMarca = Math.max(30, doc.getTextWidth(marca) + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Treino Personalizado', M, 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(pdfTxt(pl.aluno), M + largMarca, 9.5);
    doc.setFontSize(14);
    const mesTitulo = pdfTxt(`${MESES[m - 1]} ${y}`);
    doc.text(mesTitulo, W - M, 9.5, { align: 'right' });
    if (op.logo) {
      const t = tamanhoLogo(op.logo, 34, 10);
      const lx = W - M - doc.getTextWidth(mesTitulo) - 6 - t.w;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(lx - 1.5, 1.5, t.w + 3, 12, 1.2, 1.2, 'F');
      doc.addImage(op.logo.dataUrl, 'PNG', lx, 2.5 + (10 - t.h) / 2, t.w, t.h);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      pdfTxt(
        `${pl.objetivoNome} · ${resumoDias(pl)} · ciclo ${formatarData(pl.inicio)} a ${formatarData(fim)}`,
      ),
      W - M - 42,
      9.5,
      { align: 'right' },
    );
    // Dias da semana
    const top = 18;
    doc.setTextColor(...MUT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('SEMANA', M + 1, top + 3.5);
    ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'].forEach((d, i) =>
      doc.text(pdfTxt(d), M + wkW + i * dW + 1.5, top + 3.5),
    );
    // Linhas do mês (segunda a domingo)
    const primeiro = `${mesTxt}-01`;
    const dow = (new Date(primeiro + 'T12:00:00').getDay() + 6) % 7;
    let seg = somarDias(primeiro, -dow);
    const rows: string[] = [];
    while (seg.slice(0, 7) <= mesTxt) {
      rows.push(seg);
      seg = somarDias(seg, 7);
    }
    const gTop = top + 5;
    const gBot = H - M - 13;
    const ativa = rows.map((s0) =>
      [0, 1, 2, 3, 4, 5, 6].some((k) => {
        const d = somarDias(s0, k);
        return d >= pl.inicio && d <= fim && d.slice(0, 7) === mesTxt;
      }),
    );
    const pesoR = ativa.map((a) => (a ? 1 : 0.42));
    const unid = (gBot - gTop) / pesoR.reduce((a, b) => a + b, 0);
    const rYs: number[] = [];
    pesoR.reduce((acc, w) => {
      rYs.push(acc);
      return acc + w * unid;
    }, gTop);

    rows.forEach((s0, ri) => {
      const ry = rYs[ri];
      const rH = pesoR[ri] * unid;
      // Coluna da semana
      const ts = [0, 1, 2, 3, 4, 5, 6]
        .map((k) => treinoDoDia(pl, somarDias(s0, k)))
        .filter((t): t is TreinoDoDia => !!t);
      doc.setDrawColor(...LIN);
      doc.setLineWidth(0.25);
      doc.rect(M, ry, wkW, rH);
      if (ts.length) {
        const sems = Array.from(new Set(ts.map((t) => t.semana)));
        const t = ts[ts.length - 1];
        let yy = ry + 4.5;
        doc.setTextColor(...INK);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.text(pdfTxt(`Sem. ${sems.join('/')}`), M + 1.5, yy);
        yy += 3.6;
        const info: string[] = [];
        if (t.fase) info.push(t.fase);
        if (t.faseForca && t.faseForca.nome !== 'Deload')
          info.push(`RIR ${t.faseForca.rir} · pausa ${t.faseForca.pausa}`);
        else if (t.prog && pl.sessoes.length)
          info.push(`Séries: ${t.prog.series} · RIR ${t.prog.rir}`);
        if (t.faseCorrida) {
          const wc = pl.corrida?.semanas[t.semana - 1];
          info.push(
            `Corrida: ${t.faseCorrida}${wc?.totalKm ? ' · ' + String(wc.totalKm).replace('.', ',') + ' km' : ''}`,
          );
        }
        if (t.deload) info.push('Semana leve');
        doc.setFont('helvetica', 'normal');
        info.forEach((x) =>
          linhasDe(x, wkW - 3, 6.2).forEach((ln) => {
            if (yy < ry + rH - 1) {
              doc.text(ln, M + 1.5, yy);
              yy += 2.7;
            }
          }),
        );
      }
      for (let k = 0; k < 7; k++) {
        const iso = somarDias(s0, k);
        const cx = M + wkW + k * dW;
        const noMes = iso.slice(0, 7) === mesTxt;
        const t = noMes ? treinoDoDia(pl, iso) : null;
        doc.setDrawColor(...LIN);
        if (!noMes) {
          doc.setFillColor(248, 249, 251);
          doc.rect(cx, ry, dW, rH, 'FD');
          continue;
        }
        if (!t) {
          doc.setFillColor(236, 238, 242);
          doc.rect(cx, ry, dW, rH, 'FD');
        } else {
          doc.rect(cx, ry, dW, rH);
          doc.setFillColor(...hex2rgb(corFaseDia(t)));
          doc.rect(cx, ry, dW, 1.3, 'F');
        }
        doc.setTextColor(...(t ? INK : MUT));
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(String(Number(iso.slice(8, 10))), cx + 1.5, ry + 5);
        if (fer[iso]) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(5.6);
          doc.setTextColor(...MUT);
          doc.text(pdfTxt(fer[iso]).slice(0, 24), cx + dW - 1.2, ry + 4.6, { align: 'right' });
        }
        if (!t) continue;
        const tags: string[] = [];
        if (t.reavaliacao) tags.push('REAVALIAÇÃO');
        if (t.corrida?.tipo === 'P') tags.push('PROVA');
        if (tags.length) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(5.8);
          doc.setTextColor(170, 20, 40);
          doc.text(pdfTxt(tags.join(' · ')), cx + 7, ry + 4.8);
        }
        const lim = ry + rH - 5.2;
        let yy = ry + 8.4;
        const linha = (txt: string, fs: number, negrito: boolean, cor: Rgb = INK, ind = 0) => {
          doc.setFont('helvetica', negrito ? 'bold' : 'normal');
          doc.setTextColor(...cor);
          for (const ln of linhasDe(txt, dW - 3 - ind, fs)) {
            if (yy > lim) return false;
            doc.text(ln, cx + 1.5 + ind, yy);
            yy += fs * 0.42;
          }
          return true;
        };
        if (t.forca) {
          const s = pl.sessoes[t.forca.sessao];
          doc.setFillColor(...hex2rgb(t.forca.cor));
          doc.circle(cx + 3.2, yy - 1.1, 1.9, 'F');
          doc.setTextColor(...hex2rgb(textoSobre(t.forca.cor)));
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.5);
          doc.text(t.forca.letra, cx + 3.2, yy - 0.2, { align: 'center' });
          linha(`${s ? s.nome : ''}${t.forca.volume ? ' (volume)' : ''}`, 6.6, true, INK, 4.2);
          const reserva = t.corrida ? 7 : 0;
          const its = s
            ? s.blocos
                .filter((b) => ['forca', 'circuito', 'diastase', 'potencia'].includes(b.tipo))
                .flatMap((b) => b.itens)
            : [];
          for (const [i, it] of its.entries()) {
            if (yy > lim - reserva) {
              linha(
                `+ ${its.length - i} exercício(s): ver folha ${t.forca.letra}`,
                5.2,
                false,
                MUT,
              );
              break;
            }
            const ser =
              t.faseForca?.nome === 'Deload'
                ? Math.max(1, Math.ceil(Number(it.series) / 2))
                : it.series;
            linha(`${it.nome.replace(/\s*\(.*?\)/g, '')} ${ser}x${repsDoItem(it, t)}`, 5.4, false);
          }
        }
        if (t.cond) linha(t.cond.nome, 6.2, true);
        if (t.mob && pl.mobilidade) linha(`Mobilidade ${pl.mobilidade.duracao}`, 6.2, true);
        if (t.corrida) {
          linha(
            `Corrida: ${t.corrida.titulo}${totalTreino(t.corrida) ? ' · ' + totalTreino(t.corrida) : ''}`,
            6.3,
            true,
          );
          (t.corrida.partes ?? []).forEach((x) => linha(x, 5.3, false));
        }
        if (t.descanso) linha('Descanso', 6.2, false, MUT);
        // "feito" + carga/PSE
        const by = ry + rH - 2;
        doc.setDrawColor(...INK);
        doc.setLineWidth(0.3);
        doc.rect(cx + 1.5, by - 2.4, 2.4, 2.4);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.4);
        doc.setTextColor(...MUT);
        doc.text('feito', cx + 4.5, by - 0.4);
        if (!t.descanso) {
          doc.text('carga/PSE', cx + 10, by - 0.4);
          doc.setDrawColor(...LIN);
          doc.line(cx + 19.5, by - 0.2, cx + dW - 1.5, by - 0.2);
        }
      }
    });

    // Legenda
    const ly = H - M - 9;
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text('Legenda', M, ly);
    let lx = M + 13;
    const fases = new Map((pl.fasesForca ?? []).map((f) => [f.nome, COR_FASE_FORCA[f.nome]]));
    fases.forEach((c, n) => {
      doc.setFillColor(...hex2rgb(c || '#5B6683'));
      doc.rect(lx, ly - 2.3, 3.2, 2.6, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...INK);
      doc.text(pdfTxt(n), lx + 4.2, ly);
      lx += doc.getTextWidth(pdfTxt(n)) + 9;
    });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUT);
    const leg = [
      pl.sessoes.length
        ? 'Letra = treino de força (folhas no final). Séries x repetições já ajustadas à fase/semana.'
        : '',
      pl.sessoes.length ? 'RIR = repetições que ainda daria para fazer.' : '',
      pl.corrida?.ritmos.length
        ? 'Ritmos: ' + pl.corrida.ritmos.map((r) => `${r.k} ${r.ritmo}`).join(' · ')
        : '',
      'PSE = esforço da sessão de 0 a 10. Marque "feito" e anote a carga.',
    ]
      .filter(Boolean)
      .join('   ');
    (doc.splitTextToSize(pdfTxt(leg), W - 2 * M - (lx - M)) as string[])
      .slice(0, 2)
      .forEach((ln, i) => doc.text(ln, lx, ly + i * 2.8));
    doc.setFontSize(6);
    doc.text(
      pdfTxt(
        `${op.marca}${op.assinatura ? ' · ' + op.assinatura : ''} · Feriados nacionais em itálico · Revise com o profissional responsável`,
      ),
      M,
      H - 3.5,
    );
    doc.text(`${pi + 1}`, W - M, H - 3.5, { align: 'right' });
  });

  // Folhas de cada treino, com colunas para a carga de cada semana
  if (op.detalhes) {
    const nSem = Math.min(8, pl.semanas);
    pl.sessoes.forEach((s) => {
      doc.addPage();
      doc.setFillColor(...hex2rgb(s.cor));
      doc.rect(0, 0, W, 13, 'F');
      doc.setTextColor(...hex2rgb(textoSobre(s.cor)));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(pdfTxt(`${s.titulo} · ${pl.aluno}`), M, 8.8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(pdfTxt(`≈ ${s.minutos} min`), W - M, 8.8, { align: 'right' });
      let y0 = 17;
      doc.setTextColor(...INK);
      const notas = [
        s.aquecimento?.length ? 'Aquecimento: ' + s.aquecimento.slice(0, 4).join('; ') : '',
        s.repeticao || '',
        s.notaFases || '',
      ].filter(Boolean);
      doc.setFontSize(7.2);
      notas.forEach((n) =>
        (doc.splitTextToSize(pdfTxt(n), W - 2 * M) as string[]).forEach((ln) => {
          doc.text(ln, M, y0);
          y0 += 3.2;
        }),
      );
      const body: RowInput[] = [];
      s.blocos.forEach((b) => {
        body.push([
          {
            content: pdfTxt(b.titulo),
            colSpan: 5 + nSem,
            styles: { fontStyle: 'bold', fillColor: [238, 241, 246] },
          },
        ]);
        b.itens.forEach((it, i) => {
          const v = linkVideo(op.videos, it.id, it.nome);
          const nome: CelulaComLink = {
            content: pdfTxt(nomeComPar(b, i)) + '\n' + pdfTxt(v.meu ? 'Meu vídeo' : 'Ver vídeo'),
            url: v.url,
          };
          body.push([
            String(i + 1),
            nome,
            pdfTxt(`${it.series} x ${it.reps}` + (it.cadencia ? `\n${textoCadencia(it)}` : '')),
            pdfTxt((it.esforco || '') + (it.tecnica ? ` | ${textoTecnica(it)}` : '')),
            pdfTxt(pausaCurta(b, i)),
            ...Array<string>(nSem).fill(''),
          ]);
        });
      });
      autoTable(doc, {
        startY: y0 + 1,
        margin: { left: M, right: M },
        head: [
          [
            '#',
            pdfTxt('Exercício'),
            pdfTxt('Séries x reps'),
            pdfTxt('Esforço'),
            'Pausa',
            ...Array.from({ length: nSem }, (_, i) => `Sem ${i + 1}\nkg/reps`),
          ],
        ],
        body,
        styles: {
          fontSize: 7.4,
          cellPadding: 1.4,
          textColor: INK,
          lineColor: LIN,
          lineWidth: 0.2,
          minCellHeight: 7,
        },
        headStyles: { fillColor: INK, textColor: 255, fontSize: 6.8 },
        columnStyles: {
          0: { cellWidth: 6 },
          1: { cellWidth: 62 },
          2: { cellWidth: 22 },
          3: { cellWidth: 20 },
          4: { cellWidth: 14 },
        },
        theme: 'grid',
        didParseCell: (d) => {
          const raw = d.cell.raw as CelulaComLink | undefined;
          if (d.section === 'body' && raw && typeof raw === 'object' && raw.url)
            d.cell.styles.textColor = [27, 95, 209];
        },
        didDrawCell: (d) => {
          const raw = d.cell.raw as CelulaComLink | undefined;
          if (d.section === 'body' && raw && typeof raw === 'object' && raw.url)
            doc.link(d.cell.x, d.cell.y, d.cell.width, d.cell.height, { url: raw.url });
        },
      });
      let y1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
      const nota = pl.fasesForca
        ? 'Fases: ' +
          pl.fasesForca
            .map(
              (f) =>
                `${f.nome} (sem. ${f.de}${f.ate > f.de ? '-' + f.ate : ''}${f.nome !== 'Deload' ? ': principais ' + f.repsP + ', acessórios ' + f.repsA + ', RIR ' + f.rir : ': metade das séries'})`,
            )
            .join(' | ')
        : pl.progressao?.length
          ? 'Progressão: ' +
            pl.progressao
              .map((r) => `S${r.semana} ${r.fase} (${r.series}, RIR ${r.rir})`)
              .join(' · ')
          : '';
      if (nota) {
        doc.setFontSize(7);
        doc.setTextColor(...MUT);
        (doc.splitTextToSize(pdfTxt(nota), W - 2 * M) as string[]).forEach((ln) => {
          if (y1 < H - 6) {
            doc.text(ln, M, y1);
            y1 += 3;
          }
        });
      }
    });
    if (pl.mobilidade) {
      doc.addPage();
      doc.setFillColor(91, 102, 131);
      doc.rect(0, 0, W, 13, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(pdfTxt(`${pl.mobilidade.titulo} · ${pl.mobilidade.duracao}`), M, 8.8);
      autoTable(doc, {
        startY: 18,
        margin: { left: M, right: M },
        head: [[pdfTxt('Exercício'), 'Dose']],
        body: pl.mobilidade.itens.map((x) => [pdfTxt(x.nome), pdfTxt(x.dose)]),
        styles: { fontSize: 8.5, textColor: INK },
        headStyles: { fillColor: INK },
        theme: 'grid',
      });
    }
  }
  return doc;
}
