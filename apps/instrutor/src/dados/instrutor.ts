import type { Instrutor } from '@apice/core';
import { ErroDados, checar, meuId, supabase } from './base';

export async function meuPerfilInstrutor(): Promise<Instrutor> {
  const id = await meuId();
  return checar(
    await supabase().from('instrutores').select('*').eq('id', id).single(),
    'carregar o seu perfil',
  );
}

export interface DadosPerfil {
  nome: string;
  nome_marca: string | null;
  whatsapp: string | null;
  cref: string | null;
}

const vazioViraNulo = (s: string | null, max: number) =>
  s && s.trim() ? s.trim().slice(0, max) : null;

export async function salvarPerfil(d: DadosPerfil): Promise<Instrutor> {
  const nome = d.nome.trim();
  if (!nome) throw new ErroDados('Escreva o seu nome.');
  const id = await meuId();
  return checar(
    await supabase()
      .from('instrutores')
      .update({
        nome: nome.slice(0, 120),
        nome_marca: vazioViraNulo(d.nome_marca, 120),
        whatsapp: vazioViraNulo(d.whatsapp, 30),
        cref: vazioViraNulo(d.cref, 30),
      })
      .eq('id', id)
      .select('*')
      .single(),
    'salvar o seu perfil',
  );
}

/** O logo fica em logos/<id do instrutor>/logo.png (só o dono grava na pasta). */
const caminhoLogo = (id: string) => `${id}/logo.png`;

/** Envia o logo (PNG já preparado) e grava o endereço no perfil. */
export async function enviarLogo(png: Blob): Promise<Instrutor> {
  const id = await meuId();
  const sb = supabase();
  const { error } = await sb.storage
    .from('logos')
    // ArrayBuffer (e não Blob): vai como a imagem pura, sem formulário em volta.
    .upload(caminhoLogo(id), await png.arrayBuffer(), { upsert: true, contentType: 'image/png', cacheControl: '3600' });
  if (error) checar({ data: null, error }, 'enviar o logo');
  const url = sb.storage.from('logos').getPublicUrl(caminhoLogo(id)).data.publicUrl;
  // "?v=" faz o celular baixar o logo novo em vez de usar o antigo guardado.
  return checar(
    await sb
      .from('instrutores')
      .update({ logo_url: `${url}?v=${Date.now()}` })
      .eq('id', id)
      .select('*')
      .single(),
    'salvar o logo no perfil',
  );
}

export async function removerLogo(): Promise<Instrutor> {
  const id = await meuId();
  const sb = supabase();
  const { error } = await sb.storage.from('logos').remove([caminhoLogo(id)]);
  if (error) checar({ data: null, error }, 'apagar o logo');
  return checar(
    await sb.from('instrutores').update({ logo_url: null }).eq('id', id).select('*').single(),
    'tirar o logo do perfil',
  );
}
