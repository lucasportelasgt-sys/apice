/**
 * Importa o backup do app atual (dados/backup-portela-AAAA-MM-DD.json) para o Supabase.
 *
 * Roda SÓ no seu computador, com a chave secreta (service role) no .env local.
 *
 *   npm run importar                    -> mostra o resumo, pede "SIM" e grava
 *   npm run importar -- --simular       -> só mostra o resumo, não grava nada
 *   npm run importar -- --testar-local  -> grava num Postgres de mentira no computador
 *                                          (prova que tudo cabe no banco; não usa internet)
 *   npm run importar -- --sem-nomes     -> esconde os nomes no resumo
 *   npm run importar -- dados/outro.json
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import {
  gravarPostgres,
  montarImportacao,
  ORDEM,
  type Importacao,
  type Linhas,
} from './importacao';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opcao = (n: string) => args.includes(n);
const semNomes = opcao('--sem-nomes');

const NOMES_TABELAS: Record<keyof Linhas, string> = {
  alunos: 'Alunos',
  anamneses: 'Anamneses',
  avaliacoes: 'Avaliações',
  fichas: 'Fichas',
  registros: 'Registros de treino',
  pagamentos: 'Pagamentos',
  modelos: 'Modelos',
  videos_exercicios: 'Vídeos próprios',
};

function acharBackup(): string {
  const dado = args.find((a) => !a.startsWith('--'));
  if (dado) return path.resolve(dado);
  const pasta = path.join(raiz, 'dados');
  const arquivos = fs.existsSync(pasta)
    ? fs
        .readdirSync(pasta)
        .filter((f) => /^backup-portela-.*\.json$/.test(f))
        .sort()
    : [];
  if (!arquivos.length) {
    throw new Error(
      'Não achei dados/backup-portela-AAAA-MM-DD.json. Exporte o backup no app atual e salve em dados/.',
    );
  }
  return path.join(pasta, arquivos[arquivos.length - 1]);
}

function mostrarResumo(imp: Importacao, arquivo: string) {
  console.log(`\nArquivo: ${path.relative(raiz, arquivo)}\n`);
  console.log('Por aluno:');
  imp.resumo.forEach((r, i) => {
    const nome = semNomes ? `Aluno ${i + 1}` : r.nome;
    console.log(
      `  • ${nome}: ${r.fichas} ficha(s)${r.fichaAtiva ? ' (1 ativa)' : ''}, ${r.registros} registro(s), ` +
        `${r.avaliacoes} avaliação(ões), ${r.pagamentos} pagamento(s)`,
    );
  });
  console.log('\nTotal a gravar:');
  for (const t of ORDEM) console.log(`  ${NOMES_TABELAS[t].padEnd(22)} ${imp.linhas[t].length}`);
  if (imp.avisos.length) {
    console.log('\nAvisos:');
    imp.avisos.forEach((a) => console.log('  ! ' + a));
  }
}

// ---------------- Teste local (PGlite) ----------------
async function testarLocal(imp: Importacao, instrutorId: string) {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  const ler = (p: string) => fs.readFileSync(path.join(raiz, 'supabase', p), 'utf8');
  await db.exec(ler('testes/supabase-falso.sql'));
  for (const m of fs
    .readdirSync(path.join(raiz, 'supabase/migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    await db.exec(ler('migrations/' + m));
  }
  await db.query(`insert into auth.users (id, email) values ($1, 'instrutor@teste.invalid')`, [
    instrutorId,
  ]);
  await db.query(`insert into public.instrutores (id, nome) values ($1, 'Instrutor de teste')`, [
    instrutorId,
  ]);
  await gravarPostgres(db, imp.linhas);
  await db.exec(`
    select set_config('request.jwt.claims', '{"sub":"${instrutorId}","role":"authenticated"}', false);
    set role authenticated;`);
  const vistos = await db.query<{ n: number }>('select count(*)::int as n from public.alunos');
  const ativas = await db.query<{ n: number }>(
    'select count(*)::int as n from public.fichas where ativa',
  );
  await db.exec('reset role');
  await db.close();
  console.log(
    `\n✔ Teste local: tudo coube no banco. O instrutor enxerga ${vistos.rows[0].n} aluno(s) e ${ativas.rows[0].n} ficha(s) ativa(s).`,
  );
}

// ---------------- Supabase de verdade ----------------
async function gravarSupabase(backup: unknown) {
  const url = process.env.VITE_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.IMPORTAR_EMAIL_INSTRUTOR?.trim().toLowerCase();
  if (!url || !chave || !email) {
    throw new Error(
      'Preencha no .env: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e IMPORTAR_EMAIL_INSTRUTOR (veja docs/supabase.md).',
    );
  }
  const sb = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

  // Acha o usuário do instrutor pelo e-mail
  let instrutorId: string | null = null;
  for (let pagina = 1; pagina < 50 && !instrutorId; pagina++) {
    const { data, error } = await sb.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw new Error('Não consegui ler os usuários: ' + error.message);
    instrutorId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (!instrutorId)
    throw new Error(`Não achei o usuário ${email} no Supabase (docs/supabase.md, passo 7).`);
  const { data: inst, error: erroInst } = await sb
    .from('instrutores')
    .select('id, nome')
    .eq('id', instrutorId)
    .maybeSingle();
  if (erroInst)
    throw new Error(
      `Não consegui ler a tabela de instrutores: ${erroInst.message}. Confira se a migração 20261204000400 foi aplicada.`,
    );
  if (!inst)
    throw new Error(`O usuário ${email} ainda não é instrutor (docs/supabase.md, passo 7).`);

  // Refaz a conversão com o id certo do instrutor
  const final = montarImportacao(backup, instrutorId);
  console.log(`\nInstrutor: ${inst.nome} (${email})`);
  console.log(
    'Se este backup já foi importado antes, os dados vindos dele são atualizados (nada é duplicado).',
  );

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const resposta = (await rl.question('\nDigite SIM para gravar no Supabase: ')).trim();
  rl.close();
  if (resposta !== 'SIM') {
    console.log('Nada foi gravado.');
    return;
  }

  for (const tabela of ORDEM) {
    const linhas = final.linhas[tabela];
    if (!linhas.length) continue;
    const onConflict = tabela === 'videos_exercicios' ? 'instrutor_id,exercicio_id' : 'id';
    for (let i = 0; i < linhas.length; i += 200) {
      const { error } = await sb.from(tabela).upsert(linhas.slice(i, i + 200), { onConflict });
      if (error) throw new Error(`Erro ao gravar ${NOMES_TABELAS[tabela]}: ${error.message}`);
    }
    console.log(`  ✔ ${NOMES_TABELAS[tabela]}: ${linhas.length}`);
  }

  // Registros antigos não devem virar alerta novo para o instrutor.
  const ids = final.linhas.registros.map((r) => r.id as string);
  if (ids.length) {
    await sb
      .from('alertas')
      .update({ resolvido_em: new Date().toISOString() })
      .in('registro_id', ids)
      .is('resolvido_em', null);
  }
  console.log('\nPronto! Abra o app do instrutor para conferir.');
}

async function main() {
  try {
    process.loadEnvFile(path.join(raiz, '.env'));
  } catch {
    /* sem .env: só funciona --simular e --testar-local */
  }
  const arquivo = acharBackup();
  const backup = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const idTeste = '00000000-0000-4000-8000-000000000001';
  const imp = montarImportacao(backup, idTeste);
  mostrarResumo(imp, arquivo);

  if (opcao('--testar-local')) return testarLocal(imp, idTeste);
  if (opcao('--simular')) {
    console.log('\n(Simulação: nada foi gravado.)');
    return;
  }
  return gravarSupabase(backup);
}

main().catch((e) => {
  console.error('\n✘ ' + (e instanceof Error ? e.message : String(e)));
  process.exit(1);
});
