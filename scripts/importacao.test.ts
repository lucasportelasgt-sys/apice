// Testa a importação com um backup INVENTADO (nada de dados reais aqui).
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { gravarPostgres, montarImportacao, numero, pressao, segundos, uuidDe } from './importacao';

const INSTRUTOR = '00000000-0000-4000-8000-000000000001';

const backupFalso = {
  app: 'Portela Treino Personalizado',
  formato: 1,
  alunos: [
    {
      id: 'a_um',
      nome: 'Fulano de Teste',
      criadoEm: '2026-11-20T12:00:00.000Z',
      atualizadoEm: '2026-11-21T12:00:00.000Z',
      perfis: ['Dor joelho 4/10'],
      anamnese: {
        nome: 'Fulano de Teste',
        nascimento: '1990-05-10',
        sexo: 'M',
        peso: '80',
        parq: [false, false, false, false, false, false, false],
        telefone: '(00) 0000-0000',
      },
      avaliacoes: [
        {
          data: '2026-11-21',
          peso: 80.5,
          cintura: null,
          paS: null,
          paD: null,
          fcRep: null,
          testes: {},
          rm1: {},
        },
        { data: '2026-11-28', peso: 9999, cintura: '85,5', testes: {}, rm1: {} },
        { data: 'ontem', peso: 80 },
      ],
      ultimaFicha: { id: 'f_nova' },
      fin: {
        tipo: 'pagante',
        plano: 'Mensal',
        valor: '150,00',
        vencDia: 10,
        pagamentos: [{ ref: '2026-11', data: '2026-11-08', valor: '150' }, { ref: 'xx' }],
      },
      paginaAluno: 'https://exemplo.invalid/pagina',
    },
    {
      id: 'a_dois',
      nome: 'Beltrana de Teste',
      anamnese: { nome: 'Beltrana de Teste', sexo: 'F' },
      avaliacoes: [],
    },
  ],
  fichas: {
    a_um: [
      {
        id: 'f_velha',
        alunoId: 'a_um',
        criadaEm: '2026-11-01T12:00:00.000Z',
        anamnese: {},
        extrasOn: { alerta: true },
        plano: { inicio: '2026-11-02', semanas: 4, sessoes: [] },
        registros: [],
      },
      {
        id: 'f_nova',
        alunoId: 'a_um',
        criadaEm: '2026-11-21T12:00:00.000Z',
        anamnese: { peso: '80' },
        plano: { inicio: '2026-11-23', semanas: 8, sessoes: [] },
        registros: [
          {
            id: 'r1',
            criadoEm: '2026-11-23T20:00:00.000Z',
            data: '2026-11-23',
            tipo: 'forca',
            letra: 'A',
            pse: '7',
            nota: 'ok',
            itens: [
              { id: 'supino_barra', nome: 'Supino', kg: '40,5', reps: '10, 10, 9', rir: '2' },
            ],
          },
          {
            id: 'r1b',
            criadoEm: '2026-11-23T21:00:00.000Z',
            data: '2026-11-23',
            tipo: 'forca',
            letra: 'A',
            pse: '8',
            itens: [],
          },
          {
            id: 'r2',
            criadoEm: '2026-11-24T20:00:00.000Z',
            data: '2026-11-24',
            tipo: 'corrida',
            km: '5,2',
            tempo: '31:12',
            pse: '9',
            origem: 'aluno',
            dor: [{ regiao: 'joelho', intensidade: 8 }],
          },
        ],
      },
    ],
    a_dois: [
      {
        id: 'f_dois',
        criadaEm: '2026-12-01T12:00:00.000Z',
        plano: { inicio: '2026-12-01', semanas: 4 },
        registros: [],
      },
    ],
  },
  modelos: [{ id: 'm1', nome: 'Modelo A', plano: { sessoes: [] } }],
  configuracoes: {
    cfg_videos: { map: { supino_barra: 'https://youtu.be/x', agach: 'http://inseguro' } },
  },
};

describe('conversão do backup', () => {
  const imp = montarImportacao(backupFalso, INSTRUTOR, new Date('2026-12-04T12:00:00Z'));
  const { linhas } = imp;

  it('ids fixos: importar duas vezes não duplica', () => {
    expect(uuidDe('aluno:a_um')).toBe(uuidDe('aluno:a_um'));
    expect(uuidDe('aluno:a_um')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    const de_novo = montarImportacao(backupFalso, INSTRUTOR);
    expect(de_novo.linhas.alunos.map((a) => a.id)).toEqual(linhas.alunos.map((a) => a.id));
  });

  it('alunos, anamneses e financeiro', () => {
    expect(linhas.alunos).toHaveLength(2);
    expect(linhas.alunos[0]).toMatchObject({
      nome: 'Fulano de Teste',
      nascimento: '1990-05-10',
      sexo: 'M',
      instrutor_id: INSTRUTOR,
      financeiro: { plano: 'Mensal', valor: 150, dia_vencimento: 10 },
      extras: { id_original: 'a_um', pagina_aluno: 'https://exemplo.invalid/pagina' },
    });
    expect(linhas.anamneses).toHaveLength(2);
    expect(linhas.anamneses[0]).toMatchObject({ preenchida_por: 'instrutor', status: 'revisada' });
    expect(linhas.pagamentos).toEqual([
      expect.objectContaining({ referencia: '2026-11', valor: 150, pago_em: '2026-11-08' }),
    ]);
  });

  it('avaliações: valores absurdos ficam em branco, com aviso', () => {
    expect(linhas.avaliacoes).toHaveLength(2);
    expect(linhas.avaliacoes[1]).toMatchObject({ peso: null, cintura: 85.5 });
    expect(imp.avisos.some((a) => a.includes('peso'))).toBe(true);
    expect(imp.avisos.some((a) => a.includes('sem data válida'))).toBe(true);
  });

  it('fichas: a "última ficha" fica ativa; sem marcação, a mais recente', () => {
    const ativas = linhas.fichas
      .filter((f) => f.ativa)
      .map((f) => (f.extras as { id_original: string }).id_original);
    expect(ativas.sort()).toEqual(['f_dois', 'f_nova']);
  });

  it('registros: um por dia/tipo/letra, números convertidos, dor e origem', () => {
    expect(linhas.registros).toHaveLength(2);
    const forca = linhas.registros.find((r) => r.tipo === 'forca')!;
    expect(forca).toMatchObject({ pse: 8, letra: 'A', origem: 'instrutor' }); // ficou o último (r1b)
    const corrida = linhas.registros.find((r) => r.tipo === 'corrida')!;
    expect(corrida).toMatchObject({
      km: 5.2,
      tempo: 1872,
      pse: 9,
      letra: null,
      origem: 'aluno',
      dor: [{ regiao: 'joelho', intensidade: 8 }],
    });
  });

  it('modelos e vídeos (só https)', () => {
    expect(linhas.modelos).toHaveLength(1);
    expect(linhas.videos_exercicios).toEqual([
      { instrutor_id: INSTRUTOR, exercicio_id: 'supino_barra', url: 'https://youtu.be/x' },
    ]);
  });

  it('pressão "12 por 8" (cmHg) vira 120/80 mmHg, com aviso', () => {
    const avisos: string[] = [];
    expect(pressao('12', 50, 300, 'teste', avisos)).toBe(120);
    expect(pressao(8, 30, 200, 'teste', avisos)).toBe(80);
    expect(pressao('130', 50, 300, 'teste', avisos)).toBe(130);
    expect(pressao('', 50, 300, 'teste', avisos)).toBe(null);
    expect(avisos).toHaveLength(2);
  });

  it('utilidades', () => {
    expect(numero('1.234,5')).toBe(1234.5);
    expect(numero('')).toBe(null);
    expect(segundos('1:02:05')).toBe(3725);
    expect(segundos('45')).toBe(2700);
  });

  it('tudo cabe no banco de verdade (migrações num Postgres local)', async () => {
    const raiz = path.resolve(__dirname, '..', 'supabase');
    const db = new PGlite();
    await db.exec(fs.readFileSync(path.join(raiz, 'testes/supabase-falso.sql'), 'utf8'));
    for (const m of fs.readdirSync(path.join(raiz, 'migrations')).sort()) {
      await db.exec(fs.readFileSync(path.join(raiz, 'migrations', m), 'utf8'));
    }
    await db.query(`insert into auth.users (id) values ($1)`, [INSTRUTOR]);
    await db.query(`insert into public.instrutores (id, nome) values ($1, 'Teste')`, [INSTRUTOR]);
    await gravarPostgres(db, linhas);
    const n = await db.query<{ t: string; n: number }>(
      `select 'alunos' t, count(*)::int n from public.alunos union all
       select 'fichas_ativas', count(*)::int from public.fichas where ativa union all
       select 'registros', count(*)::int from public.registros union all
       select 'alertas', count(*)::int from public.alertas`,
    );
    expect(Object.fromEntries(n.rows.map((r) => [r.t, r.n]))).toEqual({
      alunos: 2,
      fichas_ativas: 2,
      registros: 2,
      alertas: 2, // dor e PSE 9 do registro de corrida (o comando real marca como resolvidos)
    });
    await db.close();
  }, 60_000);
});
