/**
 * Fotos de evolução do aluno (migração 20261214000100_fotos.sql).
 * Ficam no bucket PRIVADO "fotos", em <id do aluno>/<arquivo>.jpg: só o aluno e o professor
 * dele veem. A tela abre a foto baixando o arquivo com o login, nunca por um link público.
 */
import { faltaMigracao } from './avisos';
import { supabase } from './supabase';

export const FALTA_FOTOS =
  'Falta ativar as fotos de evolução no Supabase (migração 20261214000100_fotos.sql).';

export type Angulo = 'frente' | 'lado' | 'costas' | 'outro';
export const ANGULOS: Record<Angulo, string> = {
  frente: 'Frente',
  lado: 'Lado',
  costas: 'Costas',
  outro: 'Outro',
};

export interface Foto {
  id: string;
  aluno_id: string;
  caminho: string;
  data: string;
  angulo: Angulo;
  criado_por: string | null;
  criado_em: string;
}

/** Lado maior da foto guardada, em pixels: pequeno o bastante para o plano grátis. */
export const LADO_MAXIMO_FOTO = 1280;

function erroDeFoto(error: { code?: string; message?: string } | null, acao: string): never {
  if (faltaMigracao(error)) throw new Error(FALTA_FOTOS);
  const msg = error?.message ?? '';
  if (/row-level security|violates|42501|Unauthorized|403/i.test(msg))
    throw new Error(
      'Não deu para ' + acao + '. O aluno precisa ter aceitado o termo e estar ligado a você.',
    );
  throw new Error(msg || 'Não deu para ' + acao + '. Tente de novo.');
}

/** Fotos do aluno, as mais novas primeiro. 'falta' se a migração ainda não foi aplicada. */
export async function listarFotos(alunoId: string): Promise<Foto[] | 'falta'> {
  const { data, error } = await supabase()
    .from('fotos')
    .select('*')
    .eq('aluno_id', alunoId)
    .order('data', { ascending: false })
    .order('criado_em', { ascending: false });
  if (faltaMigracao(error)) return 'falta';
  if (error) erroDeFoto(error, 'carregar as fotos');
  return (data ?? []) as Foto[];
}

/** Envia a foto (já reduzida, em JPEG) e anota a data e o ângulo. */
export async function enviarFoto(
  alunoId: string,
  jpeg: Blob,
  angulo: Angulo,
  data: string,
): Promise<Foto> {
  const sufixo = Math.random().toString(36).slice(2, 8);
  const caminho = `${alunoId}/${data}-${angulo}-${sufixo}.jpg`;
  const sb = supabase();
  const envio = await sb.storage
    .from('fotos')
    .upload(caminho, jpeg, { contentType: 'image/jpeg', upsert: false });
  if (envio.error) erroDeFoto(envio.error as { message?: string }, 'enviar a foto');
  const { data: linha, error } = await sb
    .from('fotos')
    .insert({ aluno_id: alunoId, caminho, data, angulo })
    .select('*')
    .single();
  if (error) {
    // Sem o registro, o arquivo não fica sobrando.
    await sb.storage.from('fotos').remove([caminho]);
    erroDeFoto(error, 'salvar a foto');
  }
  return linha as Foto;
}

/** Baixa a foto com o login e devolve um endereço local (blob:) para mostrar na tela. */
export async function abrirFoto(caminho: string): Promise<string> {
  const { data, error } = await supabase().storage.from('fotos').download(caminho);
  if (error || !data) erroDeFoto(error as { message?: string } | null, 'abrir a foto');
  return URL.createObjectURL(data);
}

/** Apaga a foto (registro e arquivo). */
export async function apagarFoto(foto: Pick<Foto, 'id' | 'caminho'>): Promise<void> {
  const sb = supabase();
  const { error } = await sb.from('fotos').delete().eq('id', foto.id);
  if (error) erroDeFoto(error, 'apagar a foto');
  await sb.storage.from('fotos').remove([foto.caminho]);
}

/** Apaga os arquivos de todas as fotos do aluno (antes de apagar o aluno). */
export async function apagarArquivosDasFotos(alunoId: string): Promise<void> {
  const lista = await listarFotos(alunoId);
  if (lista === 'falta' || !lista.length) return;
  await supabase()
    .storage.from('fotos')
    .remove(lista.map((f) => f.caminho));
}
