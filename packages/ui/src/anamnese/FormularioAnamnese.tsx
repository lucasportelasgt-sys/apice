/**
 * Anamnese completa, com as mesmas seções e campos do app atual (vAnamnese em app.js).
 * Usada pelo instrutor e pelo aluno. No modo 'aluno', escondem-se as escolhas técnicas
 * (método, estrutura, periodização, HIIT, etapa da diástase, ciclo): quem decide é o instrutor.
 */
import { useCallback, useMemo, type ReactNode } from 'react';
import { DIAS_CURTOS, pressaoEmMmHg, type FormAnamnese } from '@apice/core';
import {
  DOR_REGIOES,
  calcIdade,
  EQ_NOMES,
  GEST_ABSOLUTAS,
  GEST_RELATIVAS,
  LOCAIS,
  OBJETIVOS,
  PARQ,
  lerTempo,
  rm1,
  tempoPrevisto,
  vdotDe,
} from '@apice/motor';
import {
  CArea,
  CMarcar,
  CMarcarLista,
  CNumero,
  COpcoes,
  CSelecao,
  CSimNao,
  CTexto,
  ContextoForm,
  Secao,
  gravarCaminho,
  lerCaminho,
} from './campos';

export type ModoAnamnese = 'instrutor' | 'aluno';

const CONDICOES: [string, string][] = [
  ['hipertensao', 'Hipertensão'],
  ['diabetes2', 'Diabetes tipo 2'],
  ['diabetes1', 'Diabetes tipo 1'],
  ['cardiopatia', 'Doença cardíaca'],
  ['asma', 'Asma ou doença pulmonar'],
  ['osteoporose', 'Osteoporose ou osteopenia'],
  ['artrose', 'Artrose'],
  ['renal', 'Doença renal'],
  ['tireoide', 'Tireoide'],
];
const SINTOMAS_PP: [string, string][] = [
  ['urina', 'Perda de urina (tosse, espirro, esforço)'],
  ['peso', 'Sensação de peso ou pressão vaginal'],
  ['dor', 'Dor pélvica ou na cicatriz'],
  ['sangramento', 'Sangramento aumentado'],
];
const DIST_OPS: [string, string][] = [
  ['', 'Nenhuma'],
  ['1609', '1 milha'],
  ['3000', '3 km'],
  ['5000', '5 km'],
  ['10000', '10 km'],
  ['21097', 'Meia maratona'],
  ['42195', 'Maratona'],
];
const diasOps = [1, 2, 3, 4, 5, 6].map(
  (d) => [d, d + (d === 1 ? ' dia' : ' dias')] as [number, string],
);

/** Seções que o aluno preenche, na ordem (a 3 só para mulheres; os testes ficam com o instrutor). */
export function etapasDaAnamnese(f: FormAnamnese): { n: number; titulo: string }[] {
  return [
    { n: 1, titulo: 'Seus dados e medidas' },
    { n: 2, titulo: 'Triagem de saúde (PAR-Q)' },
    ...(f.sexo === 'F' ? [{ n: 3, titulo: 'Gestação, pós-parto e diástase' }] : []),
    { n: 4, titulo: 'Dores e lesões' },
    { n: 5, titulo: 'Histórico e rotina' },
    { n: 6, titulo: 'Objetivo' },
  ];
}

function fmtMin(min: number) {
  const x = Math.round(min * 60);
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const s = x % 60;
  return h
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

/** Prévia do VDOT, igual a `vdotPrevia()` do app atual. */
export function vdotPrevia(f: FormAnamnese): string {
  const t = lerTempo(String(f.provaTempo ?? ''));
  const d = Number(f.provaDist);
  const c = Number((f.testes as Record<string, unknown> | undefined)?.cooper);
  const vd = d && t ? vdotDe(d, t) : c >= 1000 ? vdotDe(c, 12) : null;
  if (!vd || vd < 20 || vd > 85)
    return 'Com uma prova recente ou o teste de Cooper, o app calcula o VDOT e os ritmos de treino.';
  return `VDOT ≈ ${vd.toFixed(1).replace('.', ',')} (${d && t ? 'pela prova' : 'pelo Cooper'}): previsão de 5 km em ${fmtMin(tempoPrevisto(vd, 5000))} e 10 km em ${fmtMin(tempoPrevisto(vd, 10000))}.`;
}

/** Aviso ao lado da pressão quando o valor parece estar em cmHg ("12 por 8"). */
function AvisoPressao({ v }: { v: unknown }) {
  const p = pressaoEmMmHg(v);
  return p.convertido ? (
    <p className="ap-campo__ajuda ap-campo__ajuda--aviso" role="status">
      Parece cmHg: entendi {String(p.valor)} mmHg.
    </p>
  ) : null;
}

function Mostrar({ se, children }: { se: boolean; children: ReactNode }) {
  return se ? <>{children}</> : null;
}

export function FormularioAnamnese({
  valor,
  aoMudar,
  modo = 'instrutor',
  etapa,
}: {
  valor: FormAnamnese;
  aoMudar: (novo: FormAnamnese) => void;
  modo?: ModoAnamnese;
  /** Mostra só esta seção (o aluno preenche uma por vez; veja etapasDaAnamnese). */
  etapa?: number;
}) {
  const f = valor;
  const mudar = useCallback(
    (caminho: string, v: unknown) => aoMudar(gravarCaminho(f, caminho, v)),
    [f, aoMudar],
  );
  const ctx = useMemo(() => ({ form: f, mudar, etapa }), [f, mudar, etapa]);
  const instrutor = modo === 'instrutor';

  const fem = f.sexo === 'F';
  const gest = fem && f.estado === 'gestante';
  const pos = fem && f.estado === 'posparto';
  const diast = fem && f.estado !== 'gestante';
  const diastSim = diast && !!f.ppDiastase && f.ppDiastase !== 'nao';
  const eqOp = ['casa', 'ar_livre'].includes(String(f.local));
  const cond = (f.condicoes ?? {}) as Record<string, unknown>;
  const diab = !!(cond.diabetes1 || cond.diabetes2);
  const musc = f.modalidade !== 'corrida';
  const corre = f.modalidade === 'corrida' || f.modalidade === 'ambos';
  const eqOps = Array.from(new Set([...LOCAIS.casa.opcoes, ...LOCAIS.ar_livre.opcoes]));
  const idade = calcIdade(f);

  const rmLinha = (k: string, nome: string) => {
    const r = (lerCaminho(f, 'rm.' + k) ?? {}) as { carga?: number; reps?: number };
    const est = rm1(r.carga as number, r.reps as number);
    return (
      <div className="ap-rm" key={k}>
        <b>{nome}</b>
        <div className="ap-grade">
          <CNumero k={`rm.${k}.carga`} rotulo="Carga (kg)" />
          <CNumero k={`rm.${k}.reps`} rotulo="Repetições" />
        </div>
        {est ? <p className="ap-campo__ajuda">1RM ≈ {est} kg</p> : null}
      </div>
    );
  };

  return (
    <ContextoForm.Provider value={ctx}>
      <div className="ap-anamnese">
        <Secao
          n={1}
          cor="#D7263D"
          titulo="Dados pessoais e medidas"
          sub="Identificação, peso, altura, pressão"
          aberta
        >
          <div className="ap-grade">
            <CTexto k="nome" rotulo="Nome completo" dica="Nome do aluno" />
            <CTexto
              k="telefone"
              rotulo="WhatsApp"
              tipo="tel"
              modoTeclado="tel"
              dica="(71) 99999-9999"
            />
          </div>
          <div className="ap-grade">
            <CTexto k="nascimento" rotulo="Data de nascimento" tipo="date" />
            <Mostrar se={!f.nascimento}>
              <CNumero k="idade" rotulo="Idade (se não souber a data)" />
            </Mostrar>
          </div>
          <COpcoes
            k="sexo"
            rotulo="Sexo biológico"
            opcoes={[
              ['F', 'Feminino'],
              ['M', 'Masculino'],
            ]}
            ajuda="Usado para gestação, pós-parto e pontos de corte de força."
          />
          <div className="ap-grade">
            <CNumero k="peso" rotulo="Peso (kg)" />
            <CNumero k="altura" rotulo="Altura (cm)" />
            <CNumero k="cintura" rotulo="Cintura (cm)" />
          </div>
          <div className="ap-grade">
            <CNumero k="fcRep" rotulo="FC de repouso (bpm)" ajuda="Medida sentado, após 5 min." />
            <div>
              <CNumero k="paS" rotulo="Pressão sistólica (mmHg)" />
              <AvisoPressao v={f.paS} />
            </div>
            <div>
              <CNumero k="paD" rotulo="Pressão diastólica (mmHg)" />
              <AvisoPressao v={f.paD} />
            </div>
          </div>
          <CTexto
            k="profissao"
            rotulo="Profissão e rotina de trabalho"
            dica="Ex.: militar, muito tempo em pé"
          />
        </Secao>

        <Secao
          n={2}
          cor="#B3192C"
          titulo="Triagem de saúde"
          sub="PAR-Q+, doenças, remédios e quedas"
          aberta
        >
          <p className="ap-rotulo">Triagem baseada no PAR-Q+</p>
          {PARQ.map((q, i) => (
            <CSimNao key={i} k={`parq.${i}`} pergunta={q} numero={i + 1} />
          ))}
          {(f.parq ?? []).some(Boolean) && !f.liberacaoMedica ? (
            <div className="ap-mensagem ap-mensagem--erro" role="alert">
              Respondeu <b>sim</b> em alguma pergunta do PAR-Q: é preciso <b>liberação médica</b>{' '}
              antes de treinar.
            </div>
          ) : null}
          <CMarcar
            k="liberacaoMedica"
            rotulo={
              instrutor
                ? 'Apresentou liberação médica para exercício'
                : 'Tenho liberação do médico para fazer exercícios'
            }
          />
          <p className="ap-rotulo">Condições de saúde</p>
          <div className="ap-grade">
            {CONDICOES.map(([k, l]) => (
              <CMarcar key={k} k={`condicoes.${k}`} rotulo={l} />
            ))}
          </div>
          <Mostrar se={diab}>
            <CMarcar k="insulina" rotulo="Usa insulina" />
          </Mostrar>
          <CMarcar
            k="betabloqueador"
            rotulo="Usa betabloqueador (atenolol, propranolol, metoprolol, carvedilol…)"
          />
          <CMarcar k="queda12m" rotulo="Teve queda nos últimos 12 meses" />
          <CArea k="medicacoes" rotulo="Medicações em uso" dica="Nome e dose, se souber" />
          <CArea
            k="obsSaude"
            rotulo="Outras observações de saúde"
            dica="Cirurgias, internações, restrições do médico"
          />
        </Secao>

        <Mostrar se={fem}>
          <Secao
            n={3}
            cor="#C2477E"
            titulo="Gestação, pós-parto e diástase"
            sub="Só para mulheres"
            aberta={f.estado !== 'nenhum' || (!!f.ppDiastase && f.ppDiastase !== 'nao')}
          >
            <COpcoes
              k="estado"
              rotulo="Situação atual"
              opcoes={[
                ['nenhum', 'Nenhuma'],
                ['gestante', 'Gestante'],
                ['posparto', 'Pós-parto (até 1 ano)'],
              ]}
            />
            <Mostrar se={gest}>
              <div className="ap-grade">
                <CNumero k="gestSemanas" rotulo="Semanas de gestação" />
                <COpcoes
                  k="gestTreinava"
                  rotulo="Já treinava antes de engravidar?"
                  opcoes={[
                    ['sim', 'Sim'],
                    ['nao', 'Não'],
                  ]}
                />
              </div>
              <CMarcar k="gestLiberada" rotulo="O pré-natal liberou o exercício" />
              <p className="ap-rotulo">Contraindicações absolutas (marque se houver)</p>
              {GEST_ABSOLUTAS.map(([k, l]) => (
                <CMarcarLista key={k} k="gestAbs" valor={k} rotulo={l} />
              ))}
              <p className="ap-rotulo">Condições relativas</p>
              {GEST_RELATIVAS.map(([k, l]) => (
                <CMarcarLista key={k} k="gestRel" valor={k} rotulo={l} />
              ))}
            </Mostrar>
            <Mostrar se={pos}>
              <div className="ap-grade">
                <CNumero k="ppSemanas" rotulo="Semanas desde o parto" />
                <COpcoes
                  k="ppTipo"
                  rotulo="Tipo de parto"
                  opcoes={[
                    ['vaginal', 'Normal'],
                    ['cesarea', 'Cesárea'],
                  ]}
                />
              </div>
              <CMarcar k="ppRevisao" rotulo="Fez a revisão pós-parto e foi liberada" />
              <p className="ap-rotulo">Sintomas atuais</p>
              {SINTOMAS_PP.map(([k, l]) => (
                <CMarcarLista key={k} k="ppSintomas" valor={k} rotulo={l} />
              ))}
              <CMarcar k="ppAmamenta" rotulo="Está amamentando" />
            </Mostrar>
            <Mostrar se={diast}>
              <COpcoes
                k="ppDiastase"
                rotulo="Diástase abdominal (pós-parto ou antiga)"
                opcoes={[
                  ['nao', 'Não'],
                  ['sim', 'Sim, sem abaulamento'],
                  ['abaulamento', 'Com abaulamento ("cone")'],
                ]}
                ajuda='Abaulamento é a barriga formar um "cone" ou uma elevação na linha média ao fazer força.'
              />
              <Mostrar se={diastSim}>
                <p className="ap-campo__ajuda">
                  Como medir: deitada, joelhos dobrados, levante só a cabeça e os ombros. Conte
                  quantos dedos cabem entre os músculos 3 cm acima do umbigo, na altura e 3 cm
                  abaixo.
                </p>
                <div className="ap-grade">
                  <CNumero k="testes.dra_acima" rotulo="Acima do umbigo (dedos)" />
                  <CNumero k="testes.dra_umbigo" rotulo="Na altura do umbigo (dedos)" />
                  <CNumero k="testes.dra_abaixo" rotulo="Abaixo do umbigo (dedos)" />
                </div>
                <COpcoes
                  k="ppLinhaAlba"
                  rotulo="Tensão da linha média ao levantar a cabeça"
                  opcoes={[
                    ['firme', 'Firme: os dedos não afundam'],
                    ['macia', 'Macia: os dedos afundam'],
                  ]}
                />
                <Mostrar se={instrutor}>
                  <CSelecao
                    k="ppDiastaseEtapa"
                    rotulo="Etapa do protocolo de diástase"
                    opcoes={[
                      ['auto', 'Automática (pelo pós-parto, medida e tensão)'],
                      ['1', 'Etapa 1 — Conexão'],
                      ['2', 'Etapa 2 — Core sem carga'],
                      ['3', 'Etapa 3 — Carga progressiva'],
                      ['4', 'Etapa 4 — Retorno ao abdominal'],
                    ]}
                    ajuda="Avance uma etapa quando a aluna fizer todos os exercícios da etapa atual sem abaulamento, dor ou perda de urina por 2 semanas."
                  />
                </Mostrar>
              </Mostrar>
            </Mostrar>
          </Secao>
        </Mostrar>

        <Secao n={4} cor="#E0A100" titulo="Dores e lesões" sub="Região e intensidade">
          <p className="ap-campo__ajuda">
            Marque as regiões com dor e a intensidade (0 a 10). O app troca os exercícios que
            sobrecarregam a região.
          </p>
          {Object.entries(DOR_REGIOES).map(([r, nome]) => {
            const d = (lerCaminho(f, `dores.${r}`) ?? {}) as { on?: boolean; int?: number };
            const int = d.int ?? 3;
            return (
              <div key={r} className="ap-regiao">
                <CMarcar k={`dores.${r}.on`} rotulo={<b>{nome}</b>} />
                {d.on ? (
                  <div className="ap-regiao__detalhe">
                    <label className="ap-faixa">
                      <span>
                        Intensidade de {nome.toLowerCase()}: <b className="ap-num">{int}/10</b>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        step={1}
                        value={int}
                        onChange={(e) => mudar(`dores.${r}.int`, e.target.value)}
                      />
                    </label>
                    <CMarcar
                      k={`dores.${r}.aguda`}
                      rotulo="Aguda (menos de 6 semanas) ou após trauma"
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
          <CArea k="cirurgias" rotulo="Cirurgias, lesões antigas ou diagnósticos ortopédicos" />
        </Secao>

        <Secao
          n={5}
          cor="#14935F"
          titulo="Histórico e rotina"
          sub="Experiência, sono, preferências"
        >
          <COpcoes
            k="experiencia"
            rotulo="Experiência com musculação"
            opcoes={[
              ['nunca', 'Nunca treinou'],
              ['menos6', 'Menos de 6 meses'],
              ['6a24', '6 meses a 2 anos'],
              ['mais24', 'Mais de 2 anos'],
            ]}
          />
          <COpcoes
            k="parado"
            rotulo="Está treinando agora?"
            opcoes={[
              ['treinando', 'Sim, treinando'],
              ['ate3m', 'Parado até 3 meses'],
              ['3a12m', 'Parado 3 a 12 meses'],
              ['mais12m', 'Parado há mais de 1 ano'],
            ]}
          />
          <COpcoes
            k="atividade"
            rotulo="Outras atividades físicas na semana"
            opcoes={[
              ['nao', 'Nenhuma'],
              ['1-2', '1–2 vezes'],
              ['3+', '3 ou mais vezes'],
            ]}
          />
          <div className="ap-grade">
            <CNumero k="sono" rotulo="Horas de sono por noite" />
            <CSelecao
              k="estresse"
              rotulo="Nível de estresse"
              opcoes={[
                ['baixo', 'Baixo'],
                ['medio', 'Médio'],
                ['alto', 'Alto'],
              ]}
            />
          </div>
          <CArea k="gosta" rotulo="Do que gosta (atividades, exercícios, horários)" />
          <CArea
            k="evitar"
            rotulo="Exercícios que não pode ou não quer fazer"
            dica="Separe por vírgula. Ex.: agachamento livre, burpee"
          />
        </Secao>

        <Secao
          n={6}
          cor="#1B5FD1"
          titulo="Objetivo e planejamento"
          sub="Objetivo, dias, duração, local e ciclo"
          aberta
        >
          <CSelecao k="objetivo" rotulo="Objetivo principal" opcoes={Object.entries(OBJETIVOS)} />
          <CTexto
            k="prazo"
            rotulo="Prazo do objetivo (opcional)"
            dica="Ex.: corrida em 15/03, casamento em maio"
          />
          <COpcoes
            k="modalidade"
            rotulo={instrutor ? 'O que periodizar' : 'O que você quer treinar'}
            opcoes={[
              ['musculacao', 'Musculação'],
              ['corrida', 'Corrida'],
              ['ambos', 'Musculação + corrida'],
            ]}
            ajuda={
              instrutor
                ? 'A corrida segue as fases de Lydiard e os ritmos de Daniels (seção 5 da Base Científica).'
                : undefined
            }
          />
          <p className="ap-rotulo">Dias em que pode treinar</p>
          <div className="ap-grade">
            {DIAS_CURTOS.map((d) => (
              <CMarcarLista key={d} k="diasPreferidos" valor={d} rotulo={d} />
            ))}
          </div>
          <CSelecao
            k="horario"
            rotulo="Melhor horário"
            opcoes={[
              ['', 'Tanto faz'],
              ['manha', 'Manhã'],
              ['almoco', 'Hora do almoço'],
              ['tarde', 'Tarde'],
              ['noite', 'Noite'],
            ]}
          />
          <Mostrar se={musc}>
            <div className="ap-sub-bloco">
              <Mostrar se={instrutor}>
                <COpcoes
                  k="metodo"
                  rotulo="Método da musculação"
                  opcoes={[
                    ['auto', 'Automático'],
                    ['tradicional', 'Tradicional (séries)'],
                    ['biset', 'Biset (pares)'],
                    ['circuito', 'Circuito'],
                    ['funcional', 'Funcional'],
                  ]}
                  ajuda="No automático, o app escolhe pelo objetivo e pelo perfil (com 45 min ou menos, ou em casa, usa biset). Biset: dois exercícios seguidos, descanso só depois do par."
                />
                <COpcoes
                  k="tecnicas"
                  rotulo="Técnicas de intensidade"
                  opcoes={[
                    ['auto', 'Automático'],
                    ['sim', 'Sim'],
                    ['nao', 'Não'],
                  ]}
                  ajuda="Drop-set e rest-pause só na última série de um acessório em máquina ou cabo, nas semanas de progressão e pico. No automático, só em hipertrofia para intermediários e avançados. Nunca para iniciantes, idosos, adolescentes, gestantes, pós-parto, hipertensos ou com liberação pendente."
                />
                <COpcoes
                  k="cadencia"
                  rotulo="Cadência controlada"
                  opcoes={[
                    ['auto', 'Automático'],
                    ['sim', 'Sim'],
                    ['nao', 'Não'],
                  ]}
                  ajuda='Mostra "desça em 3 s" junto de séries × repetições, sem mudar o treino. No automático: iniciantes nas primeiras semanas, dor leve ou moderada na região do exercício e a adaptação anatômica. Com "Sim", em todos os exercícios de força aptos.'
                />
              </Mostrar>
              <div className="ap-grade">
                <CSelecao k="dias" rotulo="Dias de musculação por semana" opcoes={diasOps} numero />
                <CSelecao
                  k="duracao"
                  rotulo="Duração da sessão"
                  opcoes={[30, 45, 50, 60, 75, 90].map((d) => [d, d + ' min'])}
                  numero
                />
              </div>
              <COpcoes
                k="local"
                rotulo="Onde vai treinar"
                opcoes={Object.entries(LOCAIS).map(([k, l]) => [k, l.nome])}
              />
              <Mostrar se={eqOp}>
                <p className="ap-rotulo">Material disponível</p>
                <div className="ap-grade">
                  {eqOps.map((e) => (
                    <CMarcarLista key={e} k="equip" valor={e} rotulo={EQ_NOMES[e] ?? e} />
                  ))}
                </div>
              </Mostrar>
              <Mostrar se={instrutor}>
                <CSelecao
                  k="hiit"
                  rotulo="Incluir HIIT na musculação"
                  opcoes={[
                    ['auto', 'Automático (se a triagem liberar)'],
                    ['sim', 'Sim, se a triagem liberar'],
                    ['nao', 'Não incluir'],
                  ]}
                />
                <COpcoes
                  k="estrutura"
                  rotulo="Estrutura da semana"
                  opcoes={[
                    ['auto', 'Automático'],
                    ['repetir', 'Repetir AB'],
                    ['variar', 'Variar (ABCD…)'],
                  ]}
                  ajuda="Repetir AB: 2 ou 3 treinos diferentes, repetidos na semana (4 dias = A B A B; 3 dias = A B A / B A B). Cada músculo segue treinando 2× por semana."
                />
                <COpcoes
                  k="periodizacao"
                  rotulo="Modelo de periodização"
                  opcoes={[
                    ['auto', 'Automático'],
                    ['ondulatoria', 'Ondulatório'],
                    ['fases', 'Por fases (Bompa)'],
                  ]}
                  ajuda="Automático: por fases em ciclos de 12 semanas ou mais para hipertrofia ou força; nos outros casos, ondulatório. Gestantes, pós-parto e adolescentes ficam sempre no ondulatório."
                />
                <Mostrar se={f.periodizacao !== 'ondulatoria'}>
                  <CSelecao
                    k="macroFase"
                    rotulo="Fase do macrociclo"
                    opcoes={[
                      ['auto', 'Automático (continua a ficha anterior)'],
                      ['inicio', 'Começar do início (adaptação anatômica)'],
                      ['hip', 'Hipertrofia'],
                      ['fm', 'Força máxima'],
                      ['pot', 'Potência'],
                      ['man', 'Manutenção'],
                    ]}
                    ajuda="Vale para a periodização por fases. No automático, se a ficha anterior era por fases, a nova começa na fase seguinte (adaptação → hipertrofia → força máxima → potência ou manutenção; depois, hipertrofia de novo). Gestantes, pós-parto, adolescentes e o objetivo autonomia não usam fases."
                  />
                </Mostrar>
              </Mostrar>
            </div>
          </Mostrar>
          <Mostrar se={corre}>
            <div className="ap-sub-bloco">
              <p className="ap-rotulo">Corrida</p>
              <div className="ap-grade">
                <CSelecao
                  k="corridaDias"
                  rotulo="Dias de corrida por semana"
                  opcoes={diasOps}
                  numero
                />
                <CNumero
                  k="corridaKm"
                  rotulo="Quilômetros por semana hoje"
                  ajuda="Em branco se ainda não corre"
                />
              </div>
              <CSelecao
                k="tempoCorrida"
                rotulo="Há quanto tempo corre"
                opcoes={[
                  ['', 'Não informado'],
                  ['nunca', 'Ainda não corro'],
                  ['menos6', 'Menos de 6 meses'],
                  ['6a24', '6 meses a 2 anos'],
                  ['mais24', 'Mais de 2 anos'],
                ]}
              />
              <div className="ap-grade">
                <CSelecao k="provaDist" rotulo="Prova recente (para os ritmos)" opcoes={DIST_OPS} />
                <CTexto
                  k="provaTempo"
                  rotulo="Tempo dessa prova"
                  dica="Ex.: 25:30 ou 1:52:00"
                  ajuda={
                    instrutor
                      ? 'Sem prova? Use o teste de Cooper na parte 7'
                      : 'Nunca correu uma prova? Deixe em branco'
                  }
                />
              </div>
              <div className="ap-grade">
                <CSelecao
                  k="provaAlvo"
                  rotulo="Prova-alvo"
                  opcoes={DIST_OPS.filter(([v]) => !['1609', '3000'].includes(v))}
                />
                <CTexto k="provaData" rotulo="Data da prova-alvo" tipo="date" />
              </div>
              <p className="ap-campo__ajuda" aria-live="polite">
                {vdotPrevia(f)}
              </p>
            </div>
          </Mostrar>
          <CMarcar k="mobilidade" rotulo="Incluir um dia de mobilidade e alongamento (20–30 min)" />
          <Mostrar se={instrutor}>
            <div className="ap-grade">
              <CSelecao
                k="semanas"
                rotulo="Tempo do ciclo"
                opcoes={[4, 6, 8, 12, 16].map((d) => [d, d + ' semanas'])}
                numero
              />
              <CTexto k="inicio" rotulo="Início do ciclo" tipo="date" />
            </div>
          </Mostrar>
        </Secao>

        <Mostrar se={instrutor}>
          <Secao n={7} cor="#7A4DD8" titulo="Testes físicos" sub="Opcional">
            <p className="ap-campo__ajuda">
              Opcional. Sem testes, o app usa a experiência informada. Com testes, as cargas e a
              reavaliação ficam mais precisas.
            </p>
            <div className="ap-grade">
              <CNumero k="testes.flexoes" rotulo="Flexões até a falha (reps)" />
              <CNumero k="testes.prancha" rotulo="Prancha frontal (s)" />
              <CNumero k="testes.sts30" rotulo="Sentar e levantar em 30 s (reps)" />
              <CNumero k="testes.sts5" rotulo="5× sentar e levantar (s)" />
              <CNumero
                k="testes.tug"
                rotulo="Timed Up and Go (s)"
                ajuda={idade != null && idade >= 55 ? '12 s ou mais: risco de queda' : undefined}
              />
              <CNumero k="testes.preensao" rotulo="Preensão manual (kg)" />
              <CNumero k="testes.c6m" rotulo="Caminhada de 6 min (m)" />
              <CNumero k="testes.cooper" rotulo="Teste de Cooper 12 min (m)" />
            </div>
            <p className="ap-rotulo">
              1RM estimado (carga levantada de 3 a 10 vezes, fórmula de Epley)
            </p>
            {rmLinha('agachamento', 'Agachamento')}
            {rmLinha('supino', 'Supino')}
            {rmLinha('terra', 'Terra ou terra romeno')}
            {rmLinha('remada', 'Remada')}
            {rmLinha('legpress', 'Leg press')}
          </Secao>
        </Mostrar>
      </div>
    </ContextoForm.Provider>
  );
}
