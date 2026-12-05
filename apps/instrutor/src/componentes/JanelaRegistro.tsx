import { useState } from 'react';
import {
  formatarData,
  itensFeitos,
  itensParaAnotar,
  lerNumero,
  opcoesRegistro,
  segundosDe,
  textoRegistro,
  ultimaVez,
  type Aluno,
  type Ficha,
  type LinhaAnotada,
  type Registro,
} from '@apice/core';
import { sugestaoCarga, treinoDoDia, type Plano } from '@apice/motor';
import {
  AreaTexto,
  Botao,
  Campo,
  Grade,
  Janela,
  Selecao,
  mensagemDeErro,
  useAviso,
} from '@apice/ui';
import { excluirRegistro, salvarRegistro } from '../dados';
import { totalTreino } from '../ficha/textos';

const OPCOES_PSE = [
  { valor: '', rotulo: '—' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
    valor: String(n),
    rotulo:
      String(n) +
      ({ 3: ' · leve', 5: ' · moderado', 7: ' · difícil', 9: ' · muito difícil' }[n] ?? ''),
  })),
];

/** Linhas do formulário de força, já com a carga sugerida pela última vez. */
function linhasIniciais(plano: Plano, sel: string, data: string, regs: Registro[]): LinhaAnotada[] {
  if (!sel.startsWith('f')) return [];
  return itensParaAnotar(plano, Number(sel.slice(1))).map((it) => {
    const u = ultimaVez(regs, it.id, data);
    const sg = u ? sugestaoCarga(it, u) : null;
    const kg = sg?.kg ?? u?.kg;
    return {
      id: it.id,
      nome: it.nome,
      kg: kg != null && kg !== '' ? String(kg).replace('.', ',') : '',
      reps: '',
      rir: '',
    };
  });
}

/** Registrar o treino feito pelo aluno (o instrutor anota). */
export function JanelaRegistro({
  aluno,
  ficha,
  registros,
  dataInicial,
  aoFechar,
  aoMudar,
}: {
  aluno: Aluno;
  ficha: Ficha;
  registros: Registro[];
  dataInicial: string;
  aoFechar: () => void;
  /** Lista de registros da ficha depois de salvar ou excluir. */
  aoMudar: (registros: Registro[]) => void;
}) {
  const avisar = useAviso();
  const plano = ficha.plano;
  const [data, setData] = useState(dataInicial);
  const ops = opcoesRegistro(plano, treinoDoDia(plano, data));
  const [sel, setSel] = useState(ops[0]?.valor ?? '');
  const [linhas, setLinhas] = useState(() => linhasIniciais(plano, sel, data, registros));
  const [km, setKm] = useState(() => {
    const c = treinoDoDia(plano, data)?.corrida;
    return c?.km ? String(c.km).replace('.', ',') : '';
  });
  const [tempo, setTempo] = useState('');
  const [pse, setPse] = useState('');
  const [nota, setNota] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [excluir, setExcluir] = useState<string | null>(null);

  function mudarSessao(novaSel: string, novaData = data) {
    setSel(novaSel);
    setLinhas(linhasIniciais(plano, novaSel, novaData, registros));
    const c = treinoDoDia(plano, novaData)?.corrida;
    setKm(c?.km ? String(c.km).replace('.', ',') : '');
  }
  function mudarData(d: string) {
    setData(d);
    const novas = opcoesRegistro(plano, treinoDoDia(plano, d));
    mudarSessao(novas.some((o) => o.valor === sel) ? sel : (novas[0]?.valor ?? ''), d);
  }
  const mudarLinha = (i: number, campo: keyof LinhaAnotada, v: string) =>
    setLinhas((l) => l.map((x, j) => (j === i ? { ...x, [campo]: v } : x)));

  async function salvar() {
    if (!data) {
      avisar('Escolha a data.', 'erro');
      return;
    }
    setSalvando(true);
    try {
      const tipo = sel === 'corrida' ? 'corrida' : sel === 'mob' ? 'mob' : 'forca';
      const sessao = tipo === 'forca' ? plano.sessoes[Number(sel.slice(1))] : null;
      const reg = await salvarRegistro({
        ficha_id: ficha.id,
        aluno_id: aluno.id,
        data,
        tipo,
        letra: sessao?.letra ?? null,
        itens: tipo === 'forca' ? itensFeitos(linhas) : [],
        pse: lerNumero(pse),
        nota: nota.trim() || null,
        km: tipo === 'corrida' ? lerNumero(km) : null,
        tempo: tipo === 'corrida' ? segundosDe(tempo) : null,
        dor: null,
        origem: 'instrutor',
      });
      aoMudar(
        [reg, ...registros.filter((r) => r.id !== reg.id)].sort((a, b) =>
          b.data.localeCompare(a.data),
        ),
      );
      avisar(`Treino registrado para ${aluno.nome}.`, 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setSalvando(false);
    }
  }

  async function apagar(id: string) {
    try {
      await excluirRegistro(id);
      aoMudar(registros.filter((r) => r.id !== id));
      setExcluir(null);
      avisar('Registro excluído.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }

  const prevCorrida = sel === 'corrida' ? treinoDoDia(plano, data)?.corrida : null;
  const recentes = [...registros].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);

  return (
    <Janela
      aberta
      titulo={`Registrar treino · ${aluno.nome}`}
      aoFechar={aoFechar}
      rodape={
        <Botao onClick={salvar} disabled={salvando || !ops.length}>
          Salvar registro
        </Botao>
      }
    >
      {!ops.length ? (
        <p>Esta ficha não tem sessões para registrar.</p>
      ) : (
        <>
          <Grade>
            <Campo
              rotulo="Data"
              type="date"
              value={data}
              onChange={(e) => mudarData(e.target.value)}
            />
            <Selecao
              rotulo="Sessão"
              value={sel}
              onChange={(e) => mudarSessao(e.target.value)}
              opcoes={ops.map((o) => ({ valor: o.valor, rotulo: o.nome }))}
            />
          </Grade>

          {sel === 'corrida' ? (
            <>
              {prevCorrida ? (
                <p className="ap-pequeno">
                  <b>Previsto:</b> {prevCorrida.titulo}
                  {totalTreino(prevCorrida) ? ' · ' + totalTreino(prevCorrida) : ''}
                  <span className="ap-suave ap-bloco">{prevCorrida.partes.join(' · ')}</span>
                </p>
              ) : null}
              <Grade>
                <Campo
                  rotulo="Distância (km)"
                  inputMode="decimal"
                  value={km}
                  onChange={(e) => setKm(e.target.value)}
                />
                <Campo
                  rotulo="Tempo (ex.: 42:30)"
                  placeholder="min:seg"
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                />
              </Grade>
            </>
          ) : sel === 'mob' ? (
            <p className="ap-pequeno">
              {(plano.mobilidade?.itens ?? []).map((x) => x.nome).join(' · ')}
            </p>
          ) : (
            <>
              <p className="ap-suave ap-pequeno">
                Anote a carga e as repetições de cada série, separadas por vírgula (ex.: 12, 11,
                10). Em branco = não fez. A carga já vem com a sugestão da última vez.
              </p>
              {linhas.map((l, i) => {
                const it = itensParaAnotar(plano, Number(sel.slice(1)))[i];
                const u = ultimaVez(registros, l.id, data);
                const sg = u && it ? sugestaoCarga(it, u) : null;
                return (
                  <fieldset key={l.id + i} className="ap-rg-ex">
                    <legend>{l.nome}</legend>
                    <p className="ap-pequeno ap-suave">
                      {it ? `${it.series} × ${it.reps}${it.esforco ? ' · ' + it.esforco : ''}` : ''}
                      {u ? ` · última: ${u.kg ?? '–'} kg × ${u.reps || '–'}` : ''}
                    </p>
                    {sg ? (
                      <p className={`ap-pequeno ap-sug ap-sug--${sg.tipo}`}>{sg.texto}</p>
                    ) : null}
                    <div className="ap-rg-ex__campos">
                      <label>
                        kg
                        <input
                          inputMode="decimal"
                          value={l.kg}
                          onChange={(e) => mudarLinha(i, 'kg', e.target.value)}
                        />
                      </label>
                      <label>
                        Repetições
                        <input
                          inputMode="numeric"
                          placeholder="12, 11, 10"
                          value={l.reps}
                          onChange={(e) => mudarLinha(i, 'reps', e.target.value)}
                        />
                      </label>
                      <label>
                        RIR
                        <input
                          inputMode="numeric"
                          placeholder="2"
                          value={l.rir}
                          onChange={(e) => mudarLinha(i, 'rir', e.target.value)}
                        />
                      </label>
                    </div>
                  </fieldset>
                );
              })}
            </>
          )}
          <Selecao
            rotulo="Esforço percebido da sessão (PSE 0–10)"
            value={pse}
            onChange={(e) => setPse(e.target.value)}
            opcoes={OPCOES_PSE}
          />
          <AreaTexto
            rotulo="Observações (dor, ajustes, como se sentiu)"
            rows={2}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </>
      )}

      {recentes.length ? (
        <>
          <h3 className="ap-subtitulo">Últimos registros</h3>
          <ul className="ap-lista" aria-label="Últimos registros">
            {recentes.map((r) => (
              <li key={r.id}>
                <span className="ap-pequeno">
                  <b>{formatarData(r.data)}</b> · {textoRegistro(r)}
                </span>
                {excluir === r.id ? (
                  <Botao variante="perigo" className="ap-botao--curto" onClick={() => apagar(r.id)}>
                    Confirmar
                  </Botao>
                ) : (
                  <Botao
                    variante="secundario"
                    className="ap-botao--curto"
                    onClick={() => setExcluir(r.id)}
                  >
                    Excluir
                  </Botao>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Janela>
  );
}
