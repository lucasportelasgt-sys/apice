/** Pequenas ajudas de tela, vindas do app atual (iniciais, cor do avatar, WhatsApp). */
import { calcIdade } from '@apice/motor';

export const CORES_AVATAR = ['#D7263D', '#1B5FD1', '#C98F00', '#14935F', '#7A4DD8', '#2E3A59'];

export function iniciais(nome: string): string {
  const p = String(nome || '?')
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/);
  return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

export function corAvatar(id: string): string {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length];
}

export function idadeDe(nascimento: string | null | undefined): number | null {
  return nascimento ? calcIdade({ nascimento }) : null;
}

/** Telefone brasileiro para o wa.me (55 + DDD + número), ou null. */
export function numeroWhats(telefone: string | null | undefined): string | null {
  let n = String(telefone || '').replace(/\D/g, '');
  if (n.length === 10 || n.length === 11) n = '55' + n;
  return /^55\d{10,11}$/.test(n) ? n : null;
}

/** Link do WhatsApp com o texto pronto. Sem número, abre para escolher o contato. */
export function linkWhats(telefone: string | null | undefined, texto: string): string {
  const n = numeroWhats(telefone);
  return `https://wa.me/${n ?? ''}?text=${encodeURIComponent(texto)}`;
}

export const primeiroNome = (nome: string) =>
  String(nome || '')
    .trim()
    .split(/\s+/)[0];
