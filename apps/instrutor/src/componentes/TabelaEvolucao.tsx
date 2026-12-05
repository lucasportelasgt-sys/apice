import { formatarData, formatarNumero, type Avaliacao } from '@apice/core';

/** [chave, nome, direção boa: 1 = subir é bom, -1 = descer é bom, 0 = neutro] (do app atual). */
export const METRICAS: [string, string, number][] = [
  ['peso', 'Peso (kg)', 0],
  ['cintura', 'Cintura (cm)', -1],
  ['pa', 'Pressão (mmHg)', 0],
  ['flexoes', 'Flexões (reps)', 1],
  ['prancha', 'Prancha (s)', 1],
  ['sts30', 'Sentar-levantar 30 s', 1],
  ['sts5', '5× sentar-levantar (s)', -1],
  ['tug', 'TUG (s)', -1],
  ['preensao', 'Preensão (kg)', 1],
  ['c6m', 'Caminhada 6 min (m)', 1],
  ['cooper', 'Cooper 12 min (m)', 1],
  ['dra_acima', 'Diástase acima do umbigo (dedos)', -1],
  ['dra_umbigo', 'Diástase no umbigo (dedos)', -1],
  ['dra_abaixo', 'Diástase abaixo do umbigo (dedos)', -1],
  ['rm_agachamento', '1RM agachamento (kg)', 1],
  ['rm_supino', '1RM supino (kg)', 1],
  ['rm_terra', '1RM terra (kg)', 1],
];

const numero = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export function valorMetrica(av: Avaliacao, k: string): number | string | null {
  if (k === 'pa') return av.pa_s && av.pa_d ? `${av.pa_s}/${av.pa_d}` : null;
  if (k === 'peso' || k === 'cintura') return numero(av[k]);
  if (k.startsWith('rm_')) return numero(av.rm?.[k.slice(3)]);
  return numero(av.testes?.[k]);
}

const mostrar = (v: number | string | null) =>
  v == null ? '—' : typeof v === 'number' ? formatarNumero(v, v % 1 ? 1 : 0) : v;

export function TabelaEvolucao({ avaliacoes }: { avaliacoes: Avaliacao[] }) {
  const avs = [...avaliacoes].sort((a, b) => a.data.localeCompare(b.data)).slice(-4);
  if (!avs.length)
    return (
      <p className="ap-suave">
        Sem avaliações registradas. As medidas e testes da anamnese viram uma avaliação ao salvar.
      </p>
    );
  return (
    <div className="ap-tabela-rolagem">
      <table className="ap-tabela">
        <caption className="ap-so-leitor">Evolução das avaliações</caption>
        <thead>
          <tr>
            <th scope="col">Medida</th>
            {avs.map((a) => (
              <th key={a.id} scope="col">
                {formatarData(a.data)}
              </th>
            ))}
            <th scope="col">Variação</th>
          </tr>
        </thead>
        <tbody>
          {METRICAS.map(([k, nome, dir]) => {
            const vals = avs.map((av) => valorMetrica(av, k));
            if (vals.every((v) => v == null)) return null;
            const nums = vals.filter((v): v is number => typeof v === 'number');
            let delta = '';
            let classe = '';
            if (nums.length >= 2) {
              const d = Math.round((nums[nums.length - 1] - nums[0]) * 10) / 10;
              delta = (d > 0 ? '+' : '') + formatarNumero(d, d % 1 ? 1 : 0);
              if (dir !== 0 && d !== 0) classe = d * dir > 0 ? 'ap-melhorou' : 'ap-piorou';
            }
            return (
              <tr key={k}>
                <th scope="row">{nome}</th>
                {vals.map((v, i) => (
                  <td key={i} className="ap-num">
                    {mostrar(v)}
                  </td>
                ))}
                <td className={`ap-num ${classe}`}>{delta}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
