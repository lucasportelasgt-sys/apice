/** Partes da ficha (iguais às do app atual), uma função por seção. */
import type { ReactNode } from 'react';
import { formatarData } from '@apice/core';
import { MUSCULOS, volumeSemanal, type Plano } from '@apice/motor';
import { Cartao, Marcacao } from '@apice/ui';
import {
  COR_FASE_CORRIDA,
  COR_FASE_FORCA,
  COR_TREINO_CORRIDA,
  ORDEM_ALERTA,
  URL_BASE_CIENTIFICA,
  textoMacrociclo,
  rotacaoTxt,
  textoSobre,
  totalSemana,
  totalTreino,
  type ExtrasLigados,
} from './textos';

const ICONE_ALERTA: Record<string, string> = {
  bloqueio: '!',
  liberacao: '+',
  atencao: '!',
  info: 'i',
};

export function Alertas({ plano }: { plano: Plano }) {
  const lista = [...(plano.alertas ?? [])].sort(
    (a, b) => ORDEM_ALERTA.indexOf(a.nivel) - ORDEM_ALERTA.indexOf(b.nivel),
  );
  if (!lista.length) return null;
  return (
    <div className="ap-alertas" aria-label="Alertas da triagem">
      {lista.map((a, i) => (
        <div key={i} className={`ap-alerta ap-alerta--${a.nivel}`}>
          <span className="ap-alerta__ic" aria-hidden="true">
            {ICONE_ALERTA[a.nivel] ?? 'i'}
          </span>
          <div>
            <p>{a.texto}</p>
            {a.ref ? <span className="ap-etiqueta">Base: {a.ref} do documento</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

const COR_SEV: Record<number, string> = { 1: '#14935F', 2: '#E0A100', 3: '#B3192C' };

export function Seguranca({ plano }: { plano: Plano }) {
  const lista = plano.seguranca ?? [];
  if (!lista.length) return null;
  const trocas = (plano.trocasPadrao ?? []) as string[];
  return (
    <Cartao titulo="Cuidados por região">
      <p className="ap-suave">
        O app tira os exercícios que carregam demais a região conforme a intensidade da dor. O botão
        Trocar também só oferece opções seguras. Regra geral: dor de até 3/10 durante o exercício,
        que volta ao normal até a manhã seguinte, é aceitável. O estudo de referência aceita até
        5/10; o app usa 3/10 por cautela.
      </p>
      {lista.map((r) => (
        <div key={r.regiao} className="ap-seg-regiao" style={{ borderLeftColor: COR_SEV[r.sev] }}>
          <p>
            <b>{r.nome}</b> · <span className="ap-num">{r.int}/10</span>
            {r.aguda ? ' · recente' : ''} · {r.sevNome}
          </p>
          <p className="ap-pequeno">{r.orientacao}</p>
          {r.totalRemovidos ? (
            <p className="ap-pequeno">
              <b>Saíram da ficha:</b> {r.removidos.join(', ')}
              {r.totalRemovidos > r.removidos.length
                ? ` e mais ${r.totalRemovidos - r.removidos.length}`
                : ''}
              .
            </p>
          ) : null}
          {r.priorizados.length ? (
            <p className="ap-pequeno">
              <b>Priorizados:</b> {r.priorizados.join(', ')}.
            </p>
          ) : null}
        </div>
      ))}
      {trocas.length ? (
        <p className="ap-suave">
          Sem opção segura no padrão original, a ficha trocou: {trocas.join('; ')}.
        </p>
      ) : null}
    </Cartao>
  );
}

export function Resumo({ plano }: { plano: Plano }) {
  const par = plano.parametros ?? {};
  const soCorrida = plano.modalidade === 'corrida';
  const tiles: [string, string, string][] = soCorrida
    ? [
        ['Corrida', par.volume, '#D7263D'],
        ['Ritmos', par.reps, '#1B5FD1'],
        ['Intensidades', par.esforco, '#E0A100'],
        ['Prova', par.pausa, '#14935F'],
        ['Fases', par.aerobio, '#7A4DD8'],
      ]
    : [
        ['Volume', par.volume, '#D7263D'],
        ['Repetições', par.reps, '#1B5FD1'],
        ['Esforço', par.esforco, '#E0A100'],
        ['Pausa', par.pausa, '#14935F'],
        ['Aeróbio', par.aerobio, '#7A4DD8'],
      ];
  return (
    <Cartao titulo="Resumo da prescrição">
      <div className="ap-tiles">
        {tiles.map(([k, v, c]) => (
          <div key={k} className="ap-tile" style={{ borderTopColor: c }}>
            <div className="ap-tile__k">{k}</div>
            <div className="ap-tile__v">{v}</div>
          </div>
        ))}
      </div>
    </Cartao>
  );
}

export function Semana({ plano }: { plano: Plano }) {
  return (
    <Cartao titulo="Semana de treino">
      <ul className="ap-semana" aria-label="Semana de treino">
        {plano.semana.map((d) => {
          const tr = d.treino;
          const co = d.corrida;
          let rotulo: string | null = null;
          let cor = '';
          let nome = 'Livre';
          if (!tr && !co && d.mob) {
            rotulo = 'Mob';
            cor = '#5B6683';
            nome = 'Mobilidade';
          } else if (!tr && co) {
            rotulo = co.rotulo;
            cor = co.cor;
            nome = (co.rotulo === 'Ae' ? '' : 'Corrida: ') + co.nome;
          } else if (tr) {
            rotulo = tr.rotulo;
            cor = tr.rotulo.length > 1 ? '' : tr.cor;
            nome = tr.nome;
          }
          return (
            <li key={d.dia} className={`ap-dia${!rotulo ? ' ap-dia--livre' : ''}`}>
              <span className="ap-dia__d">{d.dia}</span>
              {rotulo ? (
                <span
                  className="ap-dia__t"
                  style={cor ? { background: cor, color: textoSobre(cor) } : undefined}
                >
                  {rotulo}
                </span>
              ) : null}
              <span className="ap-dia__nm">
                {nome}
                {tr && co ? <span className="ap-dia__run"> + corrida: {co.nome}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      {plano.rotacao ? (
        <p>
          <b>{rotacaoTxt(plano)}</b>
        </p>
      ) : null}
      <p className="ap-suave">
        {plano.corrida ? 'Corrida: L = longão, Q = principal, E = leve, R = repetições. ' : ''}
        Sugestão de dias
        {plano.sessoes.length ? '; mantenha pelo menos 48 h entre treinos dos mesmos músculos' : ''}
        .
      </p>
    </Cartao>
  );
}

function BarraFases({
  fases,
}: {
  fases: { nome: string; de: number; ate: number; cor: string }[];
}) {
  return (
    <div className="ap-fases-barra" aria-hidden="true">
      {fases.map((f, i) => (
        <span
          key={i}
          style={{ flex: f.ate - f.de + 1, background: f.cor, color: textoSobre(f.cor) }}
          title={f.nome}
        >
          {f.ate - f.de + 1 >= 2 ? f.nome : ''}
        </span>
      ))}
    </div>
  );
}

export function Corrida({ plano }: { plano: Plano }) {
  const c = plano.corrida;
  if (!c) return null;
  const titulo =
    c.modo === 'pausado'
      ? 'Corrida pausada'
      : c.modo === 'leve'
        ? 'Corrida em ritmo leve'
        : 'Corrida periodizada';
  const chips = [
    `${c.dias}× por semana`,
    c.kmSemana ? `${c.kmSemana} km/semana no início` : '',
    c.vdot ? `VDOT ${String(c.vdot).replace('.', ',')}` : '',
    c.alvo
      ? `Prova-alvo: ${String(c.alvo)}${c.semanaProva ? ' (semana ' + c.semanaProva + ')' : ''}`
      : '',
  ].filter(Boolean);
  return (
    <Cartao titulo={titulo}>
      {c.modo !== 'completo' ? (
        <div className={`ap-alerta ap-alerta--${c.modo === 'pausado' ? 'liberacao' : 'atencao'}`}>
          <span className="ap-alerta__ic" aria-hidden="true">
            {c.modo === 'pausado' ? '+' : '!'}
          </span>
          <p>
            {c.modo === 'pausado' ? 'Sem corrida por enquanto: ' : 'Só ritmo fácil: '}
            {c.motivo}.
          </p>
        </div>
      ) : null}
      <p className="ap-chips">
        {chips.map((t) => (
          <span key={t} className="ap-chip">
            {t}
          </span>
        ))}
      </p>
      {c.ritmos.length ? (
        <>
          <h3 className="ap-subtitulo">
            Ritmos {c.fonte ? <span className="ap-etiqueta">pelo {c.fonte}</span> : null}
          </h3>
          <ul className="ap-ritmos">
            {c.ritmos.map((r) => (
              <li key={r.k}>
                <span className="ap-ritmo__k">{r.k}</span>
                <span>
                  <b>{r.nome}</b> <span className="ap-num">{r.ritmo}</span>
                  <span className="ap-etiqueta ap-bloco">{r.uso}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {c.previsoes.length ? (
        <p>
          <b>Previsão de provas:</b> {c.previsoes.map((x) => `${x.dist} ${x.tempo}`).join(' · ')}
        </p>
      ) : null}
      <h3 className="ap-subtitulo">Fases do ciclo</h3>
      <BarraFases
        fases={c.fases.map((f) => ({ ...f, cor: COR_FASE_CORRIDA[f.fase] ?? '#5B6683' }))}
      />
      <ul className="ap-lista-simples">
        {c.fases.map((f, i) => (
          <li key={i}>
            <b>{f.nome}</b>{' '}
            <span className="ap-etiqueta">
              semana{f.de === f.ate ? ' ' + f.de : 's ' + f.de + '–' + f.ate}
            </span>
            <span className="ap-etiqueta ap-bloco">{f.foco}</span>
          </li>
        ))}
      </ul>
      <h3 className="ap-subtitulo">
        Treinos dia a dia <span className="ap-etiqueta">toque na semana para abrir</span>
      </h3>
      {c.semanas.map((w, i) => (
        <details
          key={w.semana}
          className={`ap-sem${w.recuperacao ? ' ap-sem--leve' : ''}`}
          open={i === 0}
        >
          <summary>
            <span className="ap-sem__n ap-num">{w.semana}</span>
            <span>
              <b>{w.faseNome}</b>
              <span className="ap-etiqueta ap-bloco">
                {totalSemana(w) || c.dias + ' sessões'}
                {w.recuperacao ? ' · recuperação' : ''}
              </span>
            </span>
          </summary>
          {w.nota ? <p className="ap-pequeno">{w.nota}</p> : null}
          {w.treinos.length ? (
            w.treinos.map((t, j) => {
              const cor = COR_TREINO_CORRIDA[t.tipo] ?? '#0E9AA7';
              return (
                <div key={j} className="ap-tr-dia" style={{ borderLeftColor: cor }}>
                  <p>
                    <span
                      className="ap-chip"
                      style={{ background: cor, color: textoSobre(cor), marginLeft: 0 }}
                    >
                      {t.dia}
                    </span>{' '}
                    <b>{t.titulo}</b>{' '}
                    {totalTreino(t) ? (
                      <span className="ap-num ap-etiqueta">{totalTreino(t)}</span>
                    ) : null}
                  </p>
                  <ul className="ap-lista-simples">
                    {t.partes.map((x, k) => (
                      <li key={k}>{x}</li>
                    ))}
                  </ul>
                </div>
              );
            })
          ) : (
            <p className="ap-suave">Sem corridas nesta semana.</p>
          )}
        </details>
      ))}
      {c.volumeEstimado ? (
        <p className="ap-suave">
          Sem km por semana na anamnese: o volume foi estimado pelo tempo de corrida e pelo ritmo
          fácil.
        </p>
      ) : null}
      {c.limites.length ? (
        <>
          <h3 className="ap-subtitulo">Limites de cada treino (Daniels)</h3>
          <ul className="ap-lista-simples">
            {c.limites.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      ) : null}
      {c.notas.map((t, i) => (
        <p key={i} className="ap-suave">
          {t}
        </p>
      ))}
    </Cartao>
  );
}

export function FasesForca({ plano }: { plano: Plano }) {
  const ff = plano.fasesForca;
  if (!ff?.length) return null;
  return (
    <Cartao titulo="Fases da musculação">
      <p className="ap-suave">
        Periodização por fases (Bompa). A ficha mostra os exercícios; as repetições, o RIR e as
        pausas seguem a fase da semana (também no calendário).
      </p>
      <BarraFases fases={ff.map((f) => ({ ...f, cor: COR_FASE_FORCA[f.nome] ?? '#5B6683' }))} />
      {textoMacrociclo(plano) ? (
        <p className="ap-pequeno">
          <b>Macrociclo:</b> {textoMacrociclo(plano)}
        </p>
      ) : null}
      <ul className="ap-lista-simples">
        {ff.map((f, i) => (
          <li
            key={i}
            style={{
              borderLeft: `4px solid ${COR_FASE_FORCA[f.nome] ?? '#5B6683'}`,
              paddingLeft: 8,
            }}
          >
            <b>{f.nome}</b>{' '}
            <span className="ap-etiqueta">
              semana {f.de}
              {f.ate > f.de ? '–' + f.ate : ''}
            </span>
            <span className="ap-pequeno ap-bloco">
              {f.nome === 'Deload'
                ? `${f.foco}. Séries: ${f.series}; RIR ${f.rir}.`
                : `Principais ${f.repsP} · acessórios ${f.repsA} · RIR ${f.rir} · pausa ${f.pausa} · séries: ${f.series.toLowerCase()}. ${f.foco}.`}
            </span>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

const GRUPOS = ['pe', 'co', 'om', 'bi', 'tr', 'qu', 'po', 'gl', 'pa', 'ab'] as const;

export function Volume({ plano }: { plano: Plano }) {
  if (!plano.sessoes.length) return null;
  const v = volumeSemanal(plano.sessoes) as Record<string, number>;
  if (!Object.values(v).some((x) => x > 0)) return null;
  const [a, b] = plano.volumeAlvo ?? [0, 0];
  const max = Math.max(b * 1.6, ...Object.values(v), 1);
  return (
    <Cartao titulo="Séries por grupo muscular na semana">
      <ul className="ap-volume" aria-label="Séries por grupo muscular">
        {GRUPOS.map((g) => (
          <li key={g}>
            <span>{MUSCULOS[g]}</span>
            <span className="ap-volume__trilha" aria-hidden="true">
              <span
                className="ap-volume__alvo"
                style={{ left: `${(a / max) * 100}%`, width: `${((b - a) / max) * 100}%` }}
              />
              <span
                className="ap-volume__barra"
                style={{ width: `${Math.min(100, ((v[g] ?? 0) / max) * 100)}%` }}
              />
            </span>
            <span className="ap-num">
              {String(Math.round((v[g] ?? 0) * 2) / 2).replace('.', ',')}
            </span>
          </li>
        ))}
      </ul>
      <p className="ap-suave">
        Barra: séries diretas + metade das indiretas. Faixa verde: alvo de {a}–{b} séries.
      </p>
    </Cartao>
  );
}

interface EtapaDra {
  n: number;
  nome: string;
  objetivo: string;
  criterio: string;
}

export function Diastase({ plano }: { plano: Plano }) {
  const d = plano.diastase as
    | {
        etapa: number;
        etapas: EtapaDra[];
        medidas?: { acima?: number; umbigo?: number; abaixo?: number };
        tensao?: string;
        abaulamento?: boolean;
      }
    | undefined;
  if (!d) return null;
  const m = d.medidas ?? {};
  const fmtD = (v?: number) =>
    v == null ? '—' : String(v).replace('.', ',') + ' dedo' + (v === 1 ? '' : 's');
  return (
    <Cartao titulo="Protocolo de diástase">
      <p className="ap-suave">
        Foco em função e tensão da linha média. O exercício reduz pouco a distância entre os retos,
        então o objetivo não é &quot;fechar&quot;, e sim fortalecer sem abaulamento.
      </p>
      <ol className="ap-dra">
        {d.etapas.map((e) => (
          <li
            key={e.n}
            className={e.n === d.etapa ? 'ap-dra--atual' : e.n < d.etapa ? 'ap-dra--feita' : ''}
          >
            <b>
              {e.n}. {e.nome}
            </b>
            {e.n === d.etapa ? <span className="ap-chip ap-chip--sucesso">Etapa atual</span> : null}
            <span className="ap-pequeno ap-bloco">{e.objetivo}</span>
          </li>
        ))}
      </ol>
      <p>
        <b>Para avançar:</b> {d.etapas[d.etapa - 1]?.criterio}
      </p>
      <p>
        <b>Medida atual:</b> acima {fmtD(m.acima)} · umbigo {fmtD(m.umbigo)} · abaixo{' '}
        {fmtD(m.abaixo)}
        {d.tensao ? ' · linha média ' + d.tensao : ''}
        {d.abaulamento ? ' · com abaulamento' : ''}
      </p>
      <p className="ap-pequeno">
        Em todos os exercícios: solte o ar no esforço e mantenha o transverso ativo. Se a barriga
        abaular, reduza a carga ou volte uma variação. Ao mudar de etapa, ajuste na anamnese e gere
        uma nova ficha.
      </p>
    </Cartao>
  );
}

export function Mobilidade({ plano }: { plano: Plano }) {
  const m = plano.mobilidade;
  if (!m) return null;
  const dia = plano.semana.find((d) => d.mob)?.dia;
  return (
    <article className="ap-sessao" style={{ borderTopColor: '#5B6683' }}>
      <header className="ap-sessao__cab" style={{ background: '#5B6683', color: '#fff' }}>
        <span className="ap-sessao__letra">M</span>
        <h2>
          {m.titulo}
          {dia ? ' · ' + dia : ''}
        </h2>
        <span className="ap-num">{m.duracao}</span>
      </header>
      <div className="ap-sessao__corpo">
        <p className="ap-pequeno">{m.nota}</p>
        <ul className="ap-lista-simples">
          {m.itens.map((x, i) => (
            <li key={i}>
              <b>{x.nome}</b> · {x.dose}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

interface Cond {
  titulo: string;
  tipo: string;
  nome: string;
  min: string;
  intensidade: string;
  aPartirSemana?: number;
}

export function Condicionamento({ plano }: { plano: Plano }) {
  const lista = (plano.condicionamento ?? []) as Cond[];
  return (
    <>
      {lista.map((c, i) => (
        <Cartao key={i} titulo={c.titulo}>
          <p>
            <b>
              {c.nome} · {c.min}
            </b>
            <span className="ap-bloco">{c.intensidade}</span>
            {c.aPartirSemana && c.aPartirSemana > 1 ? (
              <span className="ap-etiqueta ap-bloco">
                A partir da semana {c.aPartirSemana}; antes disso, faça aeróbio moderado.
              </span>
            ) : null}
          </p>
          <p className="ap-suave">
            Aquecimento de 5 min leve antes e 5 min de volta à calma depois.
          </p>
        </Cartao>
      ))}
    </>
  );
}

export function Aerobio({ plano }: { plano: Plano }) {
  const aer = plano.aerobio as
    | {
        alvo: number;
        inicial: number;
        modalidade: string;
        intensidade: string;
        hiit?: { nome: string; desc: string };
        complementoTxt?: string;
      }
    | undefined;
  if (!aer || aer.alvo == null) return null;
  const gest = /gesta/i.test(plano.perfis.join(' '));
  return (
    <Cartao titulo="Aeróbio da semana">
      <p>
        Meta de <b>{aer.alvo} min por semana</b>, começando em {aer.inicial} min. Modalidade
        preferida: {aer.modalidade.toLowerCase()}.
      </p>
      <p className="ap-suave">
        Intensidade moderada: {aer.intensidade}
        {plano.zonaMod && plano.zonaVig && !gest
          ? `. Vigorosa: FC ${plano.zonaVig[0]}–${plano.zonaVig[1]} bpm (${plano.zonaMetodo})`
          : ''}
        .
      </p>
      {aer.hiit ? (
        <p>
          <b>HIIT:</b> {aer.hiit.nome}: {aer.hiit.desc}.
        </p>
      ) : null}
      {aer.complementoTxt ? <p>{aer.complementoTxt}</p> : null}
    </Cartao>
  );
}

export function Progressao({ plano }: { plano: Plano }) {
  if (!plano.progressao.length) return null;
  return (
    <Cartao titulo="Progressão semana a semana">
      <p className="ap-suave">
        &quot;Base&quot; é a prescrição de cada exercício na ficha. RIR = repetições que ainda daria
        para fazer ao terminar a série.
      </p>
      <ol className="ap-progressao">
        {plano.progressao.map((w) => (
          <li
            key={w.semana}
            className={
              /Deload/.test(w.fase) ? 'ap-prog--deload' : /Pico/.test(w.fase) ? 'ap-prog--pico' : ''
            }
          >
            <span className="ap-num ap-prog__n">{w.semana}</span>
            <span>
              <b>{w.fase}</b>
              <span className="ap-pequeno ap-bloco">
                {w.series} · RIR {w.rir} · aeróbio {w.aerobio}
              </span>
              {w.nota ? <span className="ap-etiqueta ap-bloco">{w.nota}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </Cartao>
  );
}

export function Extras({
  plano,
  ligados,
  aoMudar,
}: {
  plano: Plano;
  ligados: ExtrasLigados;
  aoMudar: (l: ExtrasLigados) => void;
}) {
  const ex = plano.extras ?? ({} as Plano['extras']);
  const sec = (k: keyof ExtrasLigados, titulo: string, corpo: ReactNode) => (
    <div key={k}>
      <Marcacao
        rotulo={<b>{titulo}</b>}
        checked={ligados[k]}
        onChange={(e) => aoMudar({ ...ligados, [k]: e.target.checked })}
      />
      {ligados[k] ? <div className="ap-extra">{corpo}</div> : null}
    </div>
  );
  return (
    <Cartao titulo="Orientações extras">
      <p className="ap-suave">Ligue ou desligue o que entra no PDF, nas imagens e no texto.</p>
      {sec(
        'habitos',
        'Hábitos gerais',
        <ul className="ap-lista-simples">
          {(ex.habitos ?? []).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>,
      )}
      {sec(
        'alerta',
        'Sinais de alerta',
        <ul className="ap-lista-simples">
          {(ex.alerta ?? []).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>,
      )}
      {ex.reavaliacao
        ? sec(
            'reav',
            'Reavaliação programada',
            <>
              <p>
                Data sugerida: <b>{formatarData(ex.reavaliacao.data)}</b>
              </p>
              <ul className="ap-lista-simples">
                {ex.reavaliacao.testes.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </>,
          )
        : null}
    </Cartao>
  );
}

export function Regras({ plano }: { plano: Plano }) {
  if (!plano.regras?.length) return null;
  return (
    <Cartao titulo="Por que esta ficha é assim">
      <ul className="ap-lista-simples">
        {plano.regras.map((r, i) => (
          <li key={i}>
            {r.texto}{' '}
            {r.ref ? (
              <a
                className="ap-chip ap-ref"
                href={URL_BASE_CIENTIFICA}
                target="_blank"
                rel="noopener noreferrer"
              >
                {r.ref}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
