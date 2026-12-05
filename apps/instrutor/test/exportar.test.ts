import { describe, expect, it } from 'vitest';
import { EXEMPLOS_ANAMNESE, formDeExemplo } from '@apice/core';
import { gerar } from '@apice/motor';
import { csvAgenda, eventosCiclo, mesesDoCiclo } from '../src/exportar/agenda';
import { montarCalendarioPdf } from '../src/exportar/calendario';
import { montarPdfFicha, pdfTxt } from '../src/exportar/pdfFicha';
import { opcoesTexto, slug, telWhats, textoFicha } from '../src/exportar/texto';

const plano = gerar(formDeExemplo('ex1', '2027-01-04')).plano;
const extrasOn = { habitos: true, alerta: true, reav: true };
const exercicios = plano.sessoes.flatMap((s) => s.blocos.flatMap((b) => b.itens));
const contar = (txt: string, padrao: RegExp) => (txt.match(padrao) ?? []).length;

describe('PDF A4 da ficha', () => {
  it('tem um link clicável (anotação URI) em cada exercício', () => {
    const doc = montarPdfFicha(plano, {
      marca: 'Marca Teste',
      extrasOn,
      videos: { [exercicios[0].id]: 'https://youtu.be/meu-video' },
      dicas: true,
      video: true,
    });
    const pdf = doc.output();
    expect(exercicios.length).toBeGreaterThan(5);
    expect(contar(pdf, /\/S \/URI/g)).toBe(exercicios.length);
    // o vídeo do instrutor entra no lugar da busca do YouTube
    expect(pdf).toContain('https://youtu.be/meu-video');
    expect(contar(pdf, /youtube\.com\/results/g)).toBe(exercicios.length - 1);
  });

  it('sem a coluna de vídeo, não tem links', () => {
    const doc = montarPdfFicha(plano, {
      marca: 'X',
      extrasOn,
      videos: {},
      dicas: false,
      video: false,
    });
    expect(contar(doc.output(), /\/S \/URI/g)).toBe(0);
  });

  it('todos os exemplos (corrida, gestante, diástase…) geram PDF e texto sem erro', () => {
    for (const ex of EXEMPLOS_ANAMNESE) {
      const p = gerar(formDeExemplo(ex.id, '2027-01-04')).plano;
      const op = { marca: 'M', extrasOn, videos: {}, dicas: true, video: true };
      expect(montarPdfFicha(p, op).getNumberOfPages(), ex.id).toBeGreaterThan(0);
      for (const o of opcoesTexto(p)) expect(textoFicha(p, o.valor, op).length).toBeGreaterThan(20);
    }
  });

  it('troca símbolos que a fonte do PDF não tem', () =>
    expect(pdfTxt('3 × 10 — ≈20 kg → ok')).toBe('3 x 10 - ~20 kg -> ok'));
});

describe('texto para WhatsApp', () => {
  it('ficha completa com a marca do instrutor e todas as sessões', () => {
    const t = textoFicha(plano, 'todas', { marca: 'Marca Teste', extrasOn });
    expect(t.startsWith('*MARCA TESTE · TREINO PERSONALIZADO*')).toBe(true);
    plano.sessoes.forEach((s) => expect(t).toContain(`*${s.titulo}*`));
    expect(t).toContain('*Hábitos*');
  });

  it('só uma sessão, com o link do vídeo do instrutor', () => {
    const t = textoFicha(plano, '0', {
      marca: 'M',
      extrasOn: { habitos: false, alerta: false, reav: false },
      videos: { [plano.sessoes[0].blocos[0].itens[0].id]: 'https://youtu.be/x' },
    });
    expect(t).toContain('Vídeo: https://youtu.be/x');
    expect(t).not.toContain('*Hábitos*');
    if (plano.sessoes[1]) expect(t).not.toContain(`*${plano.sessoes[1].titulo}*`);
  });

  it('opções, telefone e nome do arquivo', () => {
    expect(opcoesTexto(plano)[0]).toEqual({ valor: 'todas', nome: 'Ficha completa' });
    expect(opcoesTexto(plano).length).toBeGreaterThanOrEqual(1 + plano.sessoes.length);
    expect(telWhats('(71) 99999-0000')).toBe('5571999990000');
    expect(telWhats('')).toBe('');
    expect(slug('Ana Lúcia Souza')).toBe('Ana_Lucia_Souza');
  });
});

describe('calendário e agenda', () => {
  it('um mês por folha, mais as folhas de treino com link do vídeo em cada exercício', () => {
    const meses = mesesDoCiclo(plano);
    expect(meses).toEqual([
      [2027, 1],
      [2027, 2],
    ]);
    const doc = montarCalendarioPdf(plano, { marca: 'Marca Teste', videos: {}, detalhes: true });
    const folhasTreino = plano.sessoes.length + (plano.mobilidade ? 1 : 0);
    expect(doc.getNumberOfPages()).toBe(meses.length + folhasTreino);
    expect(contar(doc.output(), /\/S \/URI/g)).toBe(exercicios.length);
    const so = montarCalendarioPdf(plano, { marca: 'M', videos: {}, detalhes: false });
    expect(so.getNumberOfPages()).toBe(meses.length);
  });

  it('CSV do Google Agenda: um evento por dia de treino, datas MM/DD/AAAA', () => {
    const ev = eventosCiclo(plano);
    const { csv, n } = csvAgenda(plano);
    expect(n).toBe(ev.length);
    expect(n).toBe(plano.semanas * plano.dias + (plano.mobilidade ? plano.semanas : 0));
    const linhas = csv.trimEnd().split('\r\n');
    expect(linhas[0]).toBe('Subject,Start Date,All Day Event,End Date,Description,Private');
    expect(linhas[1]).toMatch(/^"Treino A.* · .+",01\/04\/2027,True,01\/04\/2027,"Semana 1 de 8/);
    expect(ev.every((e) => e.data >= plano.inicio && !e.titulo.startsWith(' ·'))).toBe(true);
  });

  it('todos os exemplos geram calendário e agenda sem erro', () => {
    for (const ex of EXEMPLOS_ANAMNESE) {
      const p = gerar(formDeExemplo(ex.id, '2027-01-04')).plano;
      expect(
        montarCalendarioPdf(p, { marca: 'M', videos: {}, detalhes: true }).getNumberOfPages(),
        ex.id,
      ).toBeGreaterThan(0);
      expect(csvAgenda(p).csv.length).toBeGreaterThan(50);
    }
  });
});
