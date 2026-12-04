import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { BancoLocal, FilaOffline, resolverConflito, type Remoto } from '../src/offline';

interface Reg {
  id: string;
  atualizado_em: string;
  nota: string;
}

/**
 * Servidor falso que se comporta como o Supabase com o nosso gatilho:
 * - guarda por id;
 * - ignora atualização mais velha que a que já tem;
 * - devolve as datas no formato do Postgres ("+00:00"), diferente do celular ("Z").
 */
class ServidorFalso implements Remoto<Reg> {
  linhas = new Map<string, Reg>();
  online = true;
  private pg(iso: string) {
    return new Date(iso).toISOString().replace('Z', '+00:00');
  }
  async enviar(_t: string, linhas: Reg[]) {
    if (!this.online) throw new Error('Failed to fetch');
    for (const l of linhas) {
      const atual = this.linhas.get(l.id);
      if (atual && Date.parse(l.atualizado_em) < Date.parse(atual.atualizado_em)) continue;
      this.linhas.set(l.id, { ...l, atualizado_em: this.pg(l.atualizado_em) });
    }
  }
  async buscarPorIds(_t: string, ids: string[]) {
    if (!this.online) throw new Error('Failed to fetch');
    return ids.map((id) => this.linhas.get(id)).filter((x): x is Reg => !!x);
  }
  async buscarDesde(_t: string, desde: string | null) {
    if (!this.online) throw new Error('Failed to fetch');
    return [...this.linhas.values()].filter(
      (l) => !desde || Date.parse(l.atualizado_em) > Date.parse(desde),
    );
  }
}

let relogio = Date.parse('2027-01-05T10:00:00Z');
const agora = () => new Date(relogio);
let n = 0;

function novoCelular(servidor: ServidorFalso) {
  const db = new BancoLocal('teste-' + n++);
  return new FilaOffline<Reg>('registros', db, servidor, agora);
}

let servidor: ServidorFalso;
beforeEach(() => {
  servidor = new ServidorFalso();
  relogio = Date.parse('2027-01-05T10:00:00Z');
});

describe('fila offline', () => {
  it('sem internet: salva no celular e não perde nada', async () => {
    const cel = novoCelular(servidor);
    servidor.online = false;
    await cel.salvar({ id: 'r1', nota: 'treino A' });
    expect(await cel.estado('r1')).toBe('pendente');
    const r = await cel.sincronizar();
    expect(r.erro).toMatch(/fetch/);
    expect(r.pendentes).toBe(1);
    expect(await cel.buscar('r1')).toMatchObject({ nota: 'treino A' });
  });

  it('volta a internet: envia e marca como enviado', async () => {
    const cel = novoCelular(servidor);
    servidor.online = false;
    await cel.salvar({ id: 'r1', nota: 'treino A' });
    servidor.online = true;
    const r = await cel.sincronizar();
    expect(r).toMatchObject({ enviados: 1, pendentes: 0 });
    expect(await cel.estado('r1')).toBe('enviado');
    expect(servidor.linhas.get('r1')?.nota).toBe('treino A');
  });

  it('conflito: celular velho não apaga a versão mais nova do servidor', async () => {
    const celular = novoCelular(servidor);
    const outro = novoCelular(servidor); // ex.: o instrutor corrigindo pelo app dele
    await celular.salvar({ id: 'r1', nota: 'versão 1' });
    await celular.sincronizar();

    // O celular fica sem internet e edita às 10:05
    servidor.online = false;
    relogio += 5 * 60_000;
    await celular.salvar({ id: 'r1', nota: 'editado offline às 10:05' });

    // Outro aparelho edita às 10:10 e envia
    servidor.online = true;
    relogio += 5 * 60_000;
    await outro.receber();
    await outro.salvar({ id: 'r1', nota: 'editado online às 10:10' });
    await outro.sincronizar();

    // O celular volta: a versão dele é mais velha e perde
    const r = await celular.sincronizar();
    expect(r.pendentes).toBe(0);
    expect(servidor.linhas.get('r1')?.nota).toBe('editado online às 10:10');
    expect((await celular.buscar('r1'))?.nota).toBe('editado online às 10:10');
  });

  it('conflito: a edição offline mais nova vence', async () => {
    const celular = novoCelular(servidor);
    const outro = novoCelular(servidor);
    await outro.salvar({ id: 'r1', nota: 'do instrutor às 10:00' });
    await outro.sincronizar();
    await celular.receber();

    servidor.online = false;
    relogio += 10 * 60_000;
    await celular.salvar({ id: 'r1', nota: 'do aluno às 10:10' });
    servidor.online = true;

    // Antes de enviar, o celular baixa: não pode trocar a versão nova dele pela velha
    await celular.receber();
    expect((await celular.buscar('r1'))?.nota).toBe('do aluno às 10:10');
    expect(await celular.estado('r1')).toBe('pendente');

    await celular.sincronizar();
    expect(servidor.linhas.get('r1')?.nota).toBe('do aluno às 10:10');
    expect(await celular.estado('r1')).toBe('enviado');
  });

  it('recebe o que outro aparelho gravou', async () => {
    const a = novoCelular(servidor);
    const b = novoCelular(servidor);
    await a.salvar({ id: 'r1', nota: 'x' });
    await a.salvar({ id: 'r2', nota: 'y' });
    await a.sincronizar();
    const r = await b.sincronizar();
    expect(r.recebidos).toBe(2);
    expect((await b.listar()).map((l) => l.id).sort()).toEqual(['r1', 'r2']);
    // Sincronizar de novo não traz nada repetido
    expect((await b.sincronizar()).recebidos).toBe(0);
  });

  it('resolverConflito compara datas, não texto', () => {
    const local = { id: '1', atualizado_em: '2027-01-05T10:00:00.000Z' };
    const remoto = { id: '1', atualizado_em: '2027-01-05T10:00:00+00:00' };
    expect(resolverConflito(local, remoto)).toBe('remoto'); // empate: fica o do servidor
    expect(resolverConflito({ ...local, atualizado_em: '2027-01-05T10:00:01.000Z' }, remoto)).toBe(
      'local',
    );
  });
});
