import { useMemo } from 'react';
import {
  formatarData,
  formatarNumero,
  resumoDaSemana,
  type ItemFeito,
  type Registro,
} from '@apice/core';
import { EXI, type Plano } from '@apice/motor';
import { Cartao } from '@apice/ui';

const nomeDoItem = (i: ItemFeito) => (typeof i.nome === 'string' && i.nome) || EXI[i.id]?.n || i.id;
const kg = (v: number) => `${formatarNumero(v, v % 1 ? 1 : 0)} kg`;

/** "Sua semana": treinos feitos, quilômetros e recordes de carga, de segunda a domingo. */
export function ResumoSemana({
  plano,
  registros,
  hoje,
}: {
  plano: Plano | null | undefined;
  registros: Registro[];
  hoje: string;
}) {
  const r = useMemo(
    () => resumoDaSemana(plano, registros, hoje, nomeDoItem),
    [plano, registros, hoje],
  );
  if (!r.previstos && !r.feitos) return null;
  const completa = r.previstos > 0 && r.feitos >= r.previstos;
  return (
    <Cartao titulo="Sua semana">
      <p className="ap-suave ap-pequeno">
        De {formatarData(r.de)} a {formatarData(r.ate)}
      </p>
      <p>
        <b className="ap-num">{r.feitos}</b>
        {r.previstos ? ` de ${r.previstos}` : ''}{' '}
        {r.feitos === 1 ? 'treino feito' : 'treinos feitos'}
        {r.km ? (
          <>
            {' · '}
            <b className="ap-num">{formatarNumero(r.km, r.km % 1 ? 1 : 0)} km</b> corridos
          </>
        ) : null}
      </p>
      {completa ? (
        <p>Semana completa. Muito bem!</p>
      ) : r.feitos ? (
        <p className="ap-suave">Cada treino conta. Siga no ritmo!</p>
      ) : null}
      {r.recordes.length ? (
        <>
          <p>
            <b>{r.recordes.length === 1 ? 'Recorde da semana' : 'Recordes da semana'}</b>
          </p>
          <ul className="ap-lista-simples" aria-label="Recordes da semana">
            {r.recordes.slice(0, 5).map((x) => (
              <li key={x.nome}>
                {x.nome}: <b className="ap-num">{kg(x.kg)}</b>{' '}
                <span className="ap-suave">(antes {kg(x.antes)})</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Cartao>
  );
}
