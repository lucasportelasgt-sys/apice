/**
 * Identidade do instrutor nos PDFs e nas mensagens: marca, assinatura (nome, CREF e WhatsApp) e logo.
 */
import { NOME_APP, type Instrutor } from '@apice/core';

export interface Identidade {
  /** Nome da marca (ou o nome do instrutor, ou o nome do app). */
  marca: string;
  /** "Paulo Teste · CREF 000000-G/BA · WhatsApp (11) 99999-0000" (o que existir). */
  assinatura: string;
  logoUrl: string | null;
}

/** Logo pronto para o jsPDF: imagem PNG em dataURL e o tamanho em pixels. */
export interface LogoPdf {
  dataUrl: string;
  w: number;
  h: number;
}

/** (11) 99999-0000; se não parecer número do Brasil, devolve como veio. */
export function formatarTelefone(t: string | null | undefined): string {
  const bruto = String(t || '').trim();
  let d = bruto.replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return bruto;
}

export function identidadeDoPerfil(
  p: Pick<Instrutor, 'nome' | 'nome_marca' | 'whatsapp' | 'cref' | 'logo_url'>,
): Identidade {
  const nome = p.nome?.trim() ?? '';
  const partes = [
    nome,
    p.cref?.trim() ? 'CREF ' + p.cref.trim().replace(/^CREF\s*/i, '') : '',
    p.whatsapp?.trim() ? 'WhatsApp ' + formatarTelefone(p.whatsapp) : '',
  ].filter(Boolean);
  return {
    marca: p.nome_marca?.trim() || nome || NOME_APP,
    assinatura: partes.join(' · '),
    logoUrl: p.logo_url || null,
  };
}

/** Baixa o logo e devolve como PNG; sem internet ou com erro, segue sem logo (null). */
export async function carregarLogo(url: string | null | undefined): Promise<LogoPdf | null> {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const img = await createImageBitmap(await r.blob());
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d')?.drawImage(img, 0, 0);
    return { dataUrl: c.toDataURL('image/png'), w: img.width, h: img.height };
  } catch {
    return null;
  }
}

/** Cabe o logo numa caixa (em mm), mantendo a proporção. */
export function tamanhoLogo(l: LogoPdf, maxW: number, maxH: number): { w: number; h: number } {
  const k = Math.min(maxW / l.w, maxH / l.h);
  return { w: l.w * k, h: l.h * k };
}

const LADO_MAX = 512;
const TIPOS = ['image/png', 'image/jpeg', 'image/webp'];

/** Arquivo escolhido pelo instrutor → PNG de até 512 px no lado maior (fica leve no Storage). */
export async function prepararLogo(arquivo: File): Promise<Blob> {
  if (!TIPOS.includes(arquivo.type)) throw new Error('Escolha uma imagem PNG, JPG ou WEBP.');
  if (arquivo.size > 8 * 1024 * 1024) throw new Error('A imagem passa de 8 MB. Escolha uma menor.');
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(arquivo);
  } catch {
    throw new Error('Não deu para abrir essa imagem. Tente outra.');
  }
  const k = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não deu para preparar a imagem. Tente outra.');
  return blob;
}
