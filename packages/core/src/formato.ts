/**
 * Datas e números no formato brasileiro: dd/mm/aaaa, vírgula decimal, kg e km.
 *
 * Datas do treino são guardadas como texto 'AAAA-MM-DD' (sem hora), igual ao motor.
 * Cuidado: `new Date().toISOString()` usa o horário de Londres (UTC). À noite no Brasil,
 * ele já dá o dia seguinte. Por isso use sempre `hojeISO()` e `dataISO()`.
 */

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Date -> 'AAAA-MM-DD' no horário do aparelho. */
export function dataISO(d: Date): string {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** Hoje, 'AAAA-MM-DD', no horário do aparelho. */
export function hojeISO(agora: Date = new Date()): string {
  return dataISO(agora);
}

/** 'AAAA-MM-DD' -> Date ao meio-dia (evita pular de dia com fuso e horário de verão). */
export function deISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d, 12, 0, 0);
}

/** Soma dias a uma data 'AAAA-MM-DD'. */
export function somarDias(iso: string, dias: number): string {
  const d = deISO(iso);
  d.setDate(d.getDate() + dias);
  return dataISO(d);
}

/** '2027-01-05' -> '05/01/2027'. Aceita também Date ou texto com hora. */
export function formatarData(valor: string | Date | null | undefined): string {
  if (!valor) return '';
  const d =
    typeof valor === 'string' ? (valor.length === 10 ? deISO(valor) : new Date(valor)) : valor;
  if (Number.isNaN(d.getTime())) return '';
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** '05/01/2027' -> '2027-01-05' (null se inválida). */
export function lerData(texto: string): string | null {
  const m = String(texto || '')
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mes, a] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(a, mes - 1, d, 12);
  if (data.getFullYear() !== a || data.getMonth() !== mes - 1 || data.getDate() !== d) return null;
  return dataISO(data);
}

/** '2027-01-05' -> 'Terça, 5 de janeiro'. */
export function formatarDataLonga(iso: string): string {
  const d = deISO(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** Data e hora: '05/01/2027 às 14:30'. */
export function formatarDataHora(valor: string | Date): string {
  const d = typeof valor === 'string' ? new Date(valor) : valor;
  if (Number.isNaN(d.getTime())) return '';
  return `${formatarData(d)} às ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** 12.5 -> '12,5'. `casas` = máximo de casas decimais. */
export function formatarNumero(n: number | null | undefined, casas = 1): string {
  if (n == null || !Number.isFinite(n)) return '';
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(n);
}

/** '12,5' ou '12.5' -> 12.5 (null se não for número). */
export function lerNumero(texto: unknown): number | null {
  if (typeof texto === 'number') return Number.isFinite(texto) ? texto : null;
  const t = String(texto ?? '')
    .trim()
    .replace(/\s/g, '');
  if (!t) return null;
  // "1.234,5" (milhar com ponto) ou "12,5" ou "12.5"
  const normal = /,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

export const formatarKg = (n: number | null | undefined) =>
  n == null ? '' : `${formatarNumero(n, 1)} kg`;

export const formatarKm = (n: number | null | undefined) =>
  n == null ? '' : `${formatarNumero(n, 2)} km`;

/** 3725 -> '1:02:05'; 125 -> '2:05'. */
export function formatarDuracao(segundos: number | null | undefined): string {
  if (segundos == null || !Number.isFinite(segundos)) return '';
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${doisDigitos(m)}:${doisDigitos(r)}` : `${m}:${doisDigitos(r)}`;
}

/** Ritmo da corrida: (segundos, km) -> '5:30/km'. */
export function formatarRitmo(segundos: number, km: number): string {
  if (!(km > 0) || !(segundos > 0)) return '';
  const porKm = Math.round(segundos / km);
  return `${Math.floor(porKm / 60)}:${doisDigitos(porKm % 60)}/km`;
}

/** 150 -> 'R$ 150,00'. */
export function formatarDinheiro(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(n)
    .replace(new RegExp(String.fromCharCode(160), 'g'), ' '); // espaço que não quebra -> espaço comum
}
