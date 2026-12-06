import type { MapaVideos, VideoExercicio } from '@apice/core';
import { checar, meuId, supabase } from './base';

export { linkVideo, type MapaVideos } from '@apice/core';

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
