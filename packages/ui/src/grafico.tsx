/**
 * Gráfico de linha pequeno, em SVG (sem biblioteca), igual a `graficoLinha()` do app atual.
 * A cor diz se melhorou (verde), piorou (vermelho) ou é neutro (azul), conforme `direcao`.
 */
import { formatarData, formatarNumero } from '@apice/core';

export interface Ponto {
  /** data AAAA-MM-DD */
  x: string;
  y: number | null;
}

const W = 300;
const H = 128;
const ML = 34;
const MR = 10;
const MT = 14;
const MB = 24;

export function GraficoLinha({
  titulo,
  pontos,
  unidade,
  direcao,
  formatar,
}: {
  titulo: string;
  pontos: Ponto[];
  unidade: string;
  /** 1 = subir é bom; -1 = descer é bom; 0 = neutro */
  direcao: number;
  /** Como escrever o valor (ex.: ritmo em min:seg). */
  formatar?: (v: number) => string;
}) {
  const pts = pontos
    .filter((p): p is { x: string; y: number } => p.y != null && Number.isFinite(p.y))
    .sort((a, b) => a.x.localeCompare(b.x));
  if (pts.length < 2) return null;
  const ys = pts.map((p) => p.y);
  let lo = Math.min(...ys);
  let hi = Math.max(...ys);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.15;
  lo -= pad;
  hi += pad;
  const t = (x: string) => new Date(x + 'T12:00:00').getTime();
  const t0 = t(pts[0].x);
  const t1 = t(pts[pts.length - 1].x);
  const X = (x: string) => ML + (W - ML - MR) * (t1 === t0 ? 0.5 : (t(x) - t0) / (t1 - t0));
  const Y = (y: number) => MT + (H - MT - MB) * (1 - (y - lo) / (hi - lo));
  const f = formatar ?? ((v: number) => formatarNumero(Math.round(v * 10) / 10, v % 1 ? 1 : 0));
  const d = pts
    .map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`)
    .join(' ');
  const delta = ys[ys.length - 1] - ys[0];
  const bom = direcao === 0 || delta === 0 ? null : delta * direcao > 0;
  const cor =
    bom == null ? 'var(--cor-primaria)' : bom ? 'var(--cor-sucesso)' : 'var(--cor-perigo)';
  const max = Math.max(...ys);
  const min = Math.min(...ys);
  return (
    <figure className="ap-grafico">
      <figcaption>
        <b>{titulo}</b>
        <span className="ap-num" style={{ color: cor }}>
          {delta > 0 ? '+' : ''}
          {formatar && delta < 0 ? '−' + f(-delta) : f(delta)} {unidade}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${titulo}: de ${f(ys[0])} para ${f(ys[ys.length - 1])} ${unidade}`}
      >
        <line x1={ML} x2={W - MR} y1={H - MB} y2={H - MB} stroke="var(--cor-borda)" />
        <text x={ML - 4} y={Y(max) + 3} textAnchor="end" className="ap-grafico__eixo">
          {f(max)}
        </text>
        <text x={ML - 4} y={Y(min) + 3} textAnchor="end" className="ap-grafico__eixo">
          {f(min)}
        </text>
        <path
          d={d}
          fill="none"
          stroke={cor}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {pts.map((p) => (
          <circle
            key={p.x}
            cx={X(p.x)}
            cy={Y(p.y)}
            r="3.2"
            fill="var(--cor-superficie)"
            stroke={cor}
            strokeWidth="2"
          >
            <title>
              {formatarData(p.x)}: {f(p.y)} {unidade}
            </title>
          </circle>
        ))}
        <text x={ML} y={H - 7} className="ap-grafico__eixo">
          {formatarData(pts[0].x).slice(0, 5)}
        </text>
        <text x={W - MR} y={H - 7} textAnchor="end" className="ap-grafico__eixo">
          {formatarData(pts[pts.length - 1].x).slice(0, 5)}
        </text>
      </svg>
    </figure>
  );
}
