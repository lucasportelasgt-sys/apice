import { useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  blocosDoTermo,
  formVazio,
  NOMES_APPS,
  type AnamneseRegistro,
  type FormAnamnese,
  type Termo,
} from '@apice/core';
import {
  Botao,
  Carregando,
  CartaoInstalar,
  EtapasCadastro,
  Marcacao,
  Mensagem,
  Pagina,
  TEXTO_SITUACAO,
  mensagemDeErro,
  useAutoSalvar,
  useCarregar,
  useSessao,
} from '@apice/ui';
import { FormularioAnamnese, etapasDaAnamnese } from '@apice/ui/anamnese';
import {
  aceitarTermo,
  aceitouTermo,
  anamneseAberta,
  enviarAnamnese,
  meuCadastro,
  meuInstrutor,
  salvarRespostas,
  termoAtual,
  type MeuCadastro,
  type MeuInstrutor,
} from './dados';

const TITULO = NOMES_APPS.aluno;

function Voltar() {
  return (
    <p>
      <Link to="/" className="ap-voltar">
        ← Início
      </Link>
    </p>
  );
}

/** O aluno aceita o termo e preenche a anamnese que o professor pediu, uma seção por vez. */
export function TelaAnamnese() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id ?? '';
  const carga = useCarregar(async () => {
    const eu = await meuCadastro(uid);
    const [an, termo, instrutor] = await Promise.all([
      anamneseAberta(eu.id),
      termoAtual(),
      meuInstrutor(eu.instrutor_id),
    ]);
    const aceito = termo ? await aceitouTermo(eu.id, termo.versao) : false;
    return { eu, an, termo, instrutor, aceito };
  }, [uid]);

  let corpo;
  if (carga.erro) corpo = <Mensagem tipo="erro">{carga.erro}</Mensagem>;
  else if (!carga.dados) corpo = <Carregando />;
  else {
    const { eu, an, termo, instrutor, aceito } = carga.dados;
    if (!an)
      corpo = (
        <Mensagem>
          O seu professor ainda não pediu a sua anamnese. Quando ele pedir, ela aparece no início.
        </Mensagem>
      );
    else if (an.status === 'pendente')
      corpo = (
        <>
          <EtapasCadastro atual={3} />
          <Mensagem tipo="sucesso">
            Anamnese enviada! O seu professor vai revisar e montar o seu treino.
          </Mensagem>
          <CartaoInstalar titulo="Último passo: coloque o Ápice na tela inicial" />
        </>
      );
    else if (!termo)
      corpo = (
        <Mensagem>
          O termo de uso dos dados ainda não foi publicado, então ainda não dá para mandar dados de
          saúde. Avise o seu professor.
        </Mensagem>
      );
    else if (!aceito)
      corpo = (
        <AceitarTermo
          termo={termo}
          instrutor={instrutor}
          aoAceitar={async () => {
            await aceitarTermo(eu.id, termo.versao, uid);
            carga.setDados((d) => (d ? { ...d, aceito: true } : d));
          }}
        />
      );
    else
      corpo = (
        <Preencher
          eu={eu}
          anamnese={an}
          aoEnviar={() =>
            carga.setDados((d) => (d && d.an ? { ...d, an: { ...d.an, status: 'pendente' } } : d))
          }
        />
      );
  }

  return (
    <Pagina titulo={TITULO}>
      <Voltar />
      {corpo}
    </Pagina>
  );
}

function AceitarTermo({
  termo,
  instrutor,
  aoAceitar,
}: {
  termo: Termo;
  instrutor: MeuInstrutor | null;
  aoAceitar: () => Promise<void>;
}) {
  const [li, setLi] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aceitar() {
    setEnviando(true);
    setErro(null);
    try {
      await aoAceitar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  }

  return (
    <>
      <EtapasCadastro atual={1} />
      <h1 className="ap-titulo">Antes de começar</h1>
      <p className="ap-suave">
        A anamnese tem dados de saúde. Leia como eles são usados e aceite para continuar.
      </p>
      {instrutor ? (
        <p className="ap-pequeno">
          Responsável pelos seus dados: <b>{instrutor.nome}</b>
          {instrutor.nome_marca ? ` (${instrutor.nome_marca})` : ''}
          {instrutor.cref ? ` · CREF ${instrutor.cref}` : ''}
        </p>
      ) : null}
      <div className="ap-termo" tabIndex={0} role="document" aria-label="Termo de consentimento">
        {blocosDoTermo(termo.texto).map((b, i) =>
          b.tipo === 'titulo' ? (
            <h2 key={i}>{b.texto}</h2>
          ) : b.tipo === 'lista' ? (
            <ul key={i}>
              {b.itens.map((t, j) => (
                <li key={j}>{t}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.texto}</p>
          ),
        )}
      </div>
      <Marcacao
        rotulo={`Li e concordo com o termo (versão ${termo.versao})`}
        checked={li}
        onChange={(e) => setLi(e.target.checked)}
      />
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Botao onClick={aceitar} disabled={!li || enviando}>
        {enviando ? 'Aguarde…' : 'Aceitar e continuar'}
      </Botao>
    </>
  );
}

function Preencher({
  eu,
  anamnese,
  aoEnviar,
}: {
  eu: MeuCadastro;
  anamnese: AnamneseRegistro;
  aoEnviar: () => void;
}) {
  const [form, setForm] = useState<FormAnamnese>(() => ({
    ...formVazio(),
    nome: eu.nome,
    ...anamnese.dados,
  }));
  const [passo, setPasso] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const topo = useRef<HTMLDivElement>(null);
  const auto = useAutoSalvar(form, (f) => salvarRespostas(anamnese.id, f));

  const etapas = etapasDaAnamnese(form);
  const total = etapas.length + 1; // a última é conferir e enviar
  const atual = Math.min(passo, total - 1);
  const final = atual === etapas.length;
  const parqSim = (form.parq ?? []).some(Boolean) && !form.liberacaoMedica;

  function ir(p: number) {
    setPasso(p);
    setErro(null);
    topo.current?.scrollIntoView({ block: 'start' });
  }

  async function enviar() {
    setEnviando(true);
    setErro(null);
    try {
      await enviarAnamnese(anamnese.id, form);
      aoEnviar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  }

  return (
    <div ref={topo}>
      <EtapasCadastro atual={2} />
      <h1 className="ap-titulo">Sua anamnese</h1>
      <p className="ap-etapas" aria-live="polite">
        Etapa {atual + 1} de {total}: {final ? 'Conferir e enviar' : etapas[atual].titulo}
      </p>
      {auto.erro ? <Mensagem tipo="erro">{auto.erro}</Mensagem> : null}
      {final ? (
        <>
          <p>
            Pronto! Confira se respondeu tudo com a verdade. Depois de enviar, o seu professor
            revisa as respostas e monta o seu treino.
          </p>
          {parqSim ? (
            <Mensagem tipo="erro">
              Você respondeu <b>sim</b> em alguma pergunta da triagem de saúde. Procure um médico e
              peça a liberação para fazer exercícios antes de começar a treinar.
            </Mensagem>
          ) : null}
        </>
      ) : (
        <FormularioAnamnese valor={form} aoMudar={setForm} modo="aluno" etapa={etapas[atual].n} />
      )}
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <div className="ap-barra-acao">
        <span className="ap-etiqueta" role="status">
          {TEXTO_SITUACAO[auto.situacao]}
        </span>
        <div className="ap-linha-botoes">
          {atual > 0 ? (
            <Botao variante="secundario" onClick={() => ir(atual - 1)} disabled={enviando}>
              Voltar
            </Botao>
          ) : null}
          {final ? (
            <Botao onClick={enviar} disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar ao professor'}
            </Botao>
          ) : (
            <Botao onClick={() => ir(atual + 1)}>Próxima</Botao>
          )}
        </div>
      </div>
    </div>
  );
}
