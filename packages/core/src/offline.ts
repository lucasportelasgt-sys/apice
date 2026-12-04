/**
 * Fila offline: grava no aparelho primeiro e envia ao Supabase quando houver internet.
 *
 * - `salvar()` grava na hora no IndexedDB (via Dexie), marcado como "pendente" (salvo no celular).
 * - `sincronizar()` envia os pendentes e baixa o que mudou no servidor.
 * - Conflito: vale a versão com o `atualizado_em` mais novo. O banco aplica a mesma regra
 *   (gatilho em supabase/migrations/..._gatilhos.sql), então o resultado é igual dos dois lados.
 */
import Dexie, { type Table } from 'dexie';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface LinhaSincronizavel {
  id: string;
  atualizado_em: string;
}

export type EstadoSync = 'pendente' | 'enviado';

export const TEXTO_ESTADO: Record<EstadoSync, string> = {
  pendente: 'Salvo no celular',
  enviado: 'Enviado ao professor',
};

interface LinhaLocal {
  tabela: string;
  id: string;
  dados: LinhaSincronizavel;
  estado: EstadoSync;
}

interface Meta {
  chave: string;
  valor: string;
}

export class BancoLocal extends Dexie {
  linhas!: Table<LinhaLocal, [string, string]>;
  meta!: Table<Meta, string>;
  constructor(nome = 'apice') {
    super(nome);
    this.version(1).stores({
      linhas: '[tabela+id], tabela, [tabela+estado]',
      meta: 'chave',
    });
  }
}

/** Como falar com o servidor. Há uma versão para o Supabase e outra falsa, nos testes. */
export interface Remoto<T extends LinhaSincronizavel> {
  /** Grava (insere ou atualiza pelo id). */
  enviar(tabela: string, linhas: T[]): Promise<void>;
  buscarPorIds(tabela: string, ids: string[]): Promise<T[]>;
  /** Linhas com atualizado_em depois de `desde` (ou todas, se null). */
  buscarDesde(tabela: string, desde: string | null): Promise<T[]>;
}

const tempo = (iso: string) => Date.parse(iso);

/** Qual versão fica: 'local' ou 'remoto'. Empate fica com o servidor (já está salvo lá). */
export function resolverConflito(
  local: LinhaSincronizavel,
  remoto: LinhaSincronizavel,
): 'local' | 'remoto' {
  return tempo(local.atualizado_em) > tempo(remoto.atualizado_em) ? 'local' : 'remoto';
}

export interface ResultadoSync {
  enviados: number;
  recebidos: number;
  pendentes: number;
  erro?: string;
}

/** Margem ao baixar: relógios de celulares diferentes podem estar um pouco errados. */
const MARGEM_MS = 2 * 24 * 60 * 60 * 1000;

export class FilaOffline<T extends LinhaSincronizavel> {
  constructor(
    private readonly tabela: string,
    private readonly db: BancoLocal,
    private readonly remoto: Remoto<T>,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  /** Grava no aparelho na hora. Marca `atualizado_em` com a hora atual. */
  async salvar(dados: Omit<T, 'atualizado_em'> & { atualizado_em?: string }): Promise<T> {
    const linha = { ...dados, atualizado_em: this.agora().toISOString() } as T;
    await this.db.linhas.put({
      tabela: this.tabela,
      id: linha.id,
      dados: linha,
      estado: 'pendente',
    });
    return linha;
  }

  async buscar(id: string): Promise<T | undefined> {
    const l = await this.db.linhas.get([this.tabela, id]);
    return l?.dados as T | undefined;
  }

  async listar(): Promise<T[]> {
    const ls = await this.db.linhas.where('tabela').equals(this.tabela).toArray();
    return ls.map((l) => l.dados as T);
  }

  async estado(id: string): Promise<EstadoSync | null> {
    const l = await this.db.linhas.get([this.tabela, id]);
    return l?.estado ?? null;
  }

  async contarPendentes(): Promise<number> {
    return this.db.linhas.where('[tabela+estado]').equals([this.tabela, 'pendente']).count();
  }

  /** Envia o que está pendente. Sem internet, nada se perde: continua pendente. */
  async enviar(): Promise<number> {
    const pendentes = await this.db.linhas
      .where('[tabela+estado]')
      .equals([this.tabela, 'pendente'])
      .toArray();
    if (!pendentes.length) return 0;
    const linhas = pendentes.map((p) => p.dados as T);
    await this.remoto.enviar(this.tabela, linhas);
    // Confere o que ficou no servidor (o banco ignora versões mais velhas).
    const doServidor = await this.remoto.buscarPorIds(
      this.tabela,
      linhas.map((l) => l.id),
    );
    const porId = new Map(doServidor.map((r) => [r.id, r]));
    let enviados = 0;
    await this.db.transaction('rw', this.db.linhas, async () => {
      for (const enviado of linhas) {
        const atual = await this.db.linhas.get([this.tabela, enviado.id]);
        // Se a pessoa mexeu de novo durante o envio, a versão nova continua pendente.
        if (!atual || tempo(atual.dados.atualizado_em) !== tempo(enviado.atualizado_em)) continue;
        const servidor = porId.get(enviado.id);
        if (!servidor) continue; // não chegou: tenta de novo depois
        if (resolverConflito(enviado, servidor) === 'remoto') {
          await this.db.linhas.put({
            tabela: this.tabela,
            id: enviado.id,
            dados: servidor,
            estado: 'enviado',
          });
          enviados++;
        }
      }
    });
    return enviados;
  }

  /** Baixa do servidor o que mudou desde a última vez. */
  async receber(): Promise<number> {
    const chave = `ultimo:${this.tabela}`;
    const ultimo = (await this.db.meta.get(chave))?.valor ?? null;
    const desde = ultimo ? new Date(tempo(ultimo) - MARGEM_MS).toISOString() : null;
    const linhas = await this.remoto.buscarDesde(this.tabela, desde);
    let recebidos = 0;
    let maisNovo = ultimo;
    await this.db.transaction('rw', this.db.linhas, this.db.meta, async () => {
      for (const servidor of linhas) {
        if (!maisNovo || tempo(servidor.atualizado_em) > tempo(maisNovo))
          maisNovo = servidor.atualizado_em;
        const local = await this.db.linhas.get([this.tabela, servidor.id]);
        if (local?.estado === 'pendente' && resolverConflito(local.dados, servidor) === 'local')
          continue;
        if (
          local &&
          tempo(local.dados.atualizado_em) === tempo(servidor.atualizado_em) &&
          local.estado === 'enviado'
        )
          continue;
        await this.db.linhas.put({
          tabela: this.tabela,
          id: servidor.id,
          dados: servidor,
          estado: 'enviado',
        });
        recebidos++;
      }
      if (maisNovo) await this.db.meta.put({ chave, valor: maisNovo });
    });
    return recebidos;
  }

  /** Envia e depois recebe. Nunca lança erro: devolve o problema em `erro`. */
  async sincronizar(): Promise<ResultadoSync> {
    let enviados = 0;
    let recebidos = 0;
    try {
      enviados = await this.enviar();
      recebidos = await this.receber();
      return { enviados, recebidos, pendentes: await this.contarPendentes() };
    } catch (e) {
      return {
        enviados,
        recebidos,
        pendentes: await this.contarPendentes(),
        erro: e instanceof Error ? e.message : String(e),
      };
    }
  }
}

/** Liga a fila ao Supabase. */
export function remotoSupabase<T extends LinhaSincronizavel>(cliente: SupabaseClient): Remoto<T> {
  return {
    async enviar(tabela, linhas) {
      const { error } = await cliente.from(tabela).upsert(linhas, { onConflict: 'id' });
      if (error) throw new Error(error.message);
    },
    async buscarPorIds(tabela, ids) {
      const { data, error } = await cliente.from(tabela).select('*').in('id', ids);
      if (error) throw new Error(error.message);
      return (data ?? []) as T[];
    },
    async buscarDesde(tabela, desde) {
      let q = cliente.from(tabela).select('*').order('atualizado_em', { ascending: true });
      if (desde) q = q.gt('atualizado_em', desde);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data ?? []) as T[];
    },
  };
}
