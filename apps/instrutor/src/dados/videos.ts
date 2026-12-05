import type { VideoExercicio } from '@apice/core';
import { checar, meuId, supabase } from './base';

/** { id do exercício: link do vídeo do instrutor } */
export type MapaVideos = Record<string, string>;

export async function listarVideos(): Promise<MapaVideos> {
  const l = checar(
    await supabase().from('videos_exercicios').select('*'),
    'carregar os seus vídeos',
  ) as VideoExercicio[];
  return Object.fromEntries(l.map((v) => [v.exercicio_id, v.url]));
}

export async function salvarVideo(exercicioId: string, url: string): Promise<void> {
  const instrutor_id = await meuId();
  if (!url) {
    checar(
      await supabase().from('videos_exercicios').delete().eq('exercicio_id', exercicioId),
      'remover o vídeo',
    );
    return;
  }
  checar(
    await supabase()
      .from('videos_exercicios')
      .upsert({ instrutor_id, exercicio_id: exercicioId, url }, { onConflict: 'instrutor_id,exercicio_id' }),
    'salvar o vídeo',
  );
}

/** Link do vídeo: o do instrutor, ou uma busca no YouTube (igual a `linkVideo()` do app atual). */
export function linkVideo(
  videos: MapaVideos,
  id: string | undefined,
  nome: string,
): { url: string; meu: boolean } {
  const v = id ? videos[id] : undefined;
  if (v) return { url: v, meu: true };
  return {
    url:
      'https://www.youtube.com/results?search_query=' +
      encodeURIComponent('como fazer ' + String(nome).replace(/\(.*?\)/g, '') + ' execução correta'),
    meu: false,
  };
}
