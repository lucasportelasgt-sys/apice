// Monta as funções do Supabase que usam o motor num arquivo só (para colar no painel).
// Uso: npm run funcoes -w supabase. O teste funcoes.test.ts confere que o arquivo está em dia.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const aqui = path.dirname(fileURLToPath(import.meta.url));

export const FUNCOES = ['avisos'];

const AVISO = `// @ts-nocheck
// ARQUIVO GERADO: não edite. A fonte está em supabase/funcoes-fonte/; gere de novo com
// "npm run funcoes -w supabase". Para publicar: copie tudo e cole no editor da função no Supabase.
`;

/** Texto do arquivo da função, montado agora. */
export async function montar(nome) {
  const r = await build({
    entryPoints: [path.join(aqui, 'funcoes-fonte', `${nome}.ts`)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    banner: { js: AVISO },
    logLevel: 'silent',
  });
  return r.outputFiles[0].text.replace(/\r\n/g, '\n');
}

export const destino = (nome) => path.join(aqui, 'functions', nome, 'index.ts');

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const nome of FUNCOES) {
    fs.mkdirSync(path.dirname(destino(nome)), { recursive: true });
    fs.writeFileSync(destino(nome), await montar(nome));
    console.log('pronto:', path.relative(process.cwd(), destino(nome)));
  }
}
