/** Uma sessão da ficha (A, B, C…) com aquecimento, blocos, exercícios e volta à calma. */
import { useState } from 'react';
import { formatarData, parNoBloco, ultimaVez, type Registro } from '@apice/core';
import {
  EXI,
  nomeExercicio,
  substitutos,
  sugestaoCarga,
  type Bloco,
  type Contexto,
  type Item,
  type Sessao as TSessao,
} from '@apice/motor';
import { linkVideo, type MapaVideos } from '../dados';
import {
  corBloco,
  fmtPausa,
  textoCadencia,
  textoPausaItem,
  textoSobre,
  textoTecnica,
} from './textos';

export interface AcoesItem {
  mudar: (bi: number, ii: number, mudanca: Partial<Item>) => void;
  trocar: (bi: number, ii: number, novoId: string) => void;
  remover: (bi: number, ii: number) => void;
}

/** Prescrições mais usadas, para editar com um toque. */
const ATALHOS_SERIES: [number, string][] = [
  [3, '10'],
  [3, '12'],
  [4, '8'],
  [4, '10'],
  [4, '12'],
  [5, '5'],
];
const ATALHOS_PAUSA = [45, 60, 90, 120];

function Exercicio({
  it,
  ii,
  b,
  bi,
  s,
  editando,
  ctx,
  videos,
  registros,
  acoes,
}: {
  it: Item;
  ii: number;
  b: Bloco;
  bi: number;
  s: TSessao;
  editando: boolean;
  ctx: Contexto | null;
  videos: MapaVideos;
  registros: Registro[];
  acoes: AcoesItem | null;
}) {
  const [dica, setDica] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const video = linkVideo(videos, it.id, it.nome);
  const ult = ultimaVez(registros, it.id);
  const sg = ult ? sugestaoCarga(it, ult) : null;
  const opcoes = trocando && ctx ? substitutos(it.id, ctx, 6) : [];
  const par = b.tipo === 'circuito' ? null : parNoBloco(b.itens, ii);
  return (
    <div className="ap-ex" style={{ borderLeftColor: corBloco(b, s) }}>
      <p className="ap-ex__top">
        <span className="ap-ex__n">{ii + 1}</span>
        <span className="ap-ex__nome">
          {par ? <strong>{par} · </strong> : null}
          {it.nome}
        </span>
      </p>
      <p className="ap-chips">
        <span className="ap-ex__presc ap-num">
          {it.series} × {it.reps}
        </span>
        {it.cadencia ? <span className="ap-chip">{textoCadencia(it)}</span> : null}
        {it.esforco ? <span className="ap-chip">{it.esforco}</span> : null}
        {par ? (
          <span className="ap-chip">{textoPausaItem(b, ii)}</span>
        ) : it.pausa && b.tipo !== 'circuito' ? (
          <span className="ap-chip">Pausa {fmtPausa(it.pausa)}</span>
        ) : null}
        {it.tecnica ? (
          <span className="ap-chip" title={it.tecnica.como}>
            {textoTecnica(it)}
          </span>
        ) : null}
        {it.kg ? (
          <span className="ap-chip">
            ≈{it.pct}% 1RM · {String(it.kg).replace('.', ',')} kg
          </span>
        ) : null}
        {it.cuidado ? <span className="ap-chip ap-chip--aviso">{it.cuidado}</span> : null}
        {ult ? (
          <span className="ap-chip ap-chip--destaque">
            Última ({formatarData(ult.data).slice(0, 5)}): {ult.kg ?? '–'} kg × {ult.reps}
            {sg ? ' → ' + sg.texto : ''}
          </span>
        ) : null}
      </p>
      {dica ? <p className="ap-ex__dica">{it.dica}</p> : null}
      <div className="ap-ex__acoes">
        <button type="button" aria-expanded={dica} onClick={() => setDica(!dica)}>
          {dica ? 'Ocultar dica' : 'Como fazer'}
        </button>
        <a href={video.url} target="_blank" rel="noopener noreferrer">
          {video.meu ? 'Meu vídeo' : 'Vídeo'}
        </a>
        {acoes && EXI[it.id] ? (
          <button type="button" aria-expanded={trocando} onClick={() => setTrocando(!trocando)}>
            Trocar
          </button>
        ) : null}
        {acoes && editando ? (
          <button type="button" className="ap-perigo" onClick={() => acoes.remover(bi, ii)}>
            Remover
          </button>
        ) : null}
      </div>
      {trocando && acoes ? (
        <div className="ap-ex__subs" role="group" aria-label={`Trocar ${it.nome} por`}>
          {opcoes.length ? (
            opcoes.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  acoes.trocar(bi, ii, id);
                  setTrocando(false);
                }}
              >
                {nomeExercicio(EXI[id], ctx)}
              </button>
            ))
          ) : (
            <span className="ap-suave">Sem outra opção segura com o material disponível.</span>
          )}
        </div>
      ) : null}
      {editando && acoes ? (
        <div className="ap-ex__edit">
          <label>
            Séries
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={8}
              value={it.series}
              onChange={(e) =>
                acoes.mudar(bi, ii, { series: Math.max(0, parseInt(e.target.value, 10) || 0) })
              }
            />
          </label>
          <label>
            Repetições
            <input
              type="text"
              value={it.reps}
              onChange={(e) => acoes.mudar(bi, ii, { reps: e.target.value })}
            />
          </label>
          <label>
            Esforço
            <input
              type="text"
              value={it.esforco}
              onChange={(e) => acoes.mudar(bi, ii, { esforco: e.target.value })}
            />
          </label>
          <label>
            Pausa (s)
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={600}
              step={15}
              value={it.pausa}
              onChange={(e) =>
                acoes.mudar(bi, ii, { pausa: Math.max(0, parseInt(e.target.value, 10) || 0) })
              }
            />
          </label>
          <div className="ap-atalhos" role="group" aria-label={`Atalhos de séries de ${it.nome}`}>
            {ATALHOS_SERIES.map(([se, re]) => (
              <button
                key={`${se}x${re}`}
                type="button"
                aria-pressed={it.series === se && String(it.reps) === re}
                onClick={() => acoes.mudar(bi, ii, { series: se, reps: re })}
              >
                {se}×{re}
              </button>
            ))}
          </div>
          {b.tipo !== 'circuito' ? (
            <div className="ap-atalhos" role="group" aria-label={`Atalhos de pausa de ${it.nome}`}>
              {ATALHOS_PAUSA.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={it.pausa === p}
                  onClick={() => acoes.mudar(bi, ii, { pausa: p })}
                >
                  {fmtPausa(p)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SessaoFicha({
  s,
  editando,
  ctx,
  videos,
  registros,
  acoes,
}: {
  s: TSessao;
  editando: boolean;
  ctx: Contexto | null;
  videos: MapaVideos;
  registros: Registro[];
  acoes: AcoesItem | null;
}) {
  const c = s.cardio as (TSessao['cardio'] & { aPartirSemana?: number }) | null;
  return (
    <article className="ap-sessao" style={{ borderTopColor: s.cor }} aria-label={s.titulo}>
      <header className="ap-sessao__cab" style={{ background: s.cor, color: textoSobre(s.cor) }}>
        <span className="ap-sessao__letra">{s.letra}</span>
        <h2>{s.titulo.replace(/^Treino [A-Z] — /, '')}</h2>
        <span className="ap-num">≈ {s.minutos || '—'} min</span>
      </header>
      <div className="ap-sessao__corpo">
        {s.repeticao || s.notaFases ? (
          <p className="ap-pequeno">{[s.repeticao, s.notaFases].filter(Boolean).join(' ')}</p>
        ) : null}
        {s.aquecimento?.length ? (
          <div className="ap-bloco-ficha" style={{ borderLeftColor: '#E0A100' }}>
            <h3>
              Aquecimento <small>· 8 min</small>
            </h3>
            <ul className="ap-lista-simples">
              {s.aquecimento.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {s.blocos.map((b, bi) => (
          <div key={bi} className="ap-bloco-ficha" style={{ borderLeftColor: corBloco(b, s) }}>
            <h3>
              {b.titulo}
              {(b.aPartirSemana as number) > 1 ? (
                <small> · a partir da semana {String(b.aPartirSemana)}</small>
              ) : null}
            </h3>
            {b.itens.map((it, ii) => (
              <Exercicio
                key={`${it.id}-${ii}`}
                it={it}
                ii={ii}
                b={b}
                bi={bi}
                s={s}
                editando={editando}
                ctx={ctx}
                videos={videos}
                registros={registros}
                acoes={acoes}
              />
            ))}
          </div>
        ))}
        {c ? (
          <div className="ap-cardio">
            <b>
              {c.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'} no fim: {c.nome} · {c.min}
            </b>
            <span className="ap-bloco">{c.intensidade}</span>
            {c.aPartirSemana && c.aPartirSemana > 1 ? (
              <span className="ap-etiqueta ap-bloco">
                A partir da semana {c.aPartirSemana}; antes, faça 10–15 min moderado.
              </span>
            ) : null}
          </div>
        ) : null}
        {s.voltaCalma?.length ? (
          <div className="ap-bloco-ficha" style={{ borderLeftColor: '#2E3A59' }}>
            <h3>
              Volta à calma <small>· 5 min</small>
            </h3>
            <ul className="ap-lista-simples">
              {s.voltaCalma.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </article>
  );
}
