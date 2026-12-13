import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  formatarData,
  normalizarAnamnese,
  type Aluno,
  type AnamneseRegistro,
  type FormAnamnese,
} from '@apice/core';
import {
  Botao,
  Conteudo,
  Mensagem,
  TEXTO_SITUACAO,
  mensagemDeErro,
  useAutoSalvar,
  useAviso,
  useCarregar,
} from '@apice/ui';
import { FormularioAnamnese, ResumoTriagem } from '@apice/ui/anamnese';
import {
  formInicial,
  gerarESalvarFicha,
  listarAnamneses,
  marcarRevisada,
  obterAluno,
  salvarAnamnese,
  salvarAvaliacaoDoForm,
  sincronizarAluno,
  separarAnamneses,
} from '../dados';

const NOME_STATUS: Record<AnamneseRegistro['status'], string> = {
  rascunho: 'O aluno ainda está preenchendo',
  pendente: 'Pendente de revisão',
  revisada: 'Revisada',
};

export function Anamnese() {
  const { id = '' } = useParams();
  const carga = useCarregar(async () => {
    const [aluno, lista] = await Promise.all([obterAluno(id), listarAnamneses(id)]);
    const { pedido, atual } = separarAnamneses(lista);
    return { aluno, an: atual, pedido };
  }, [id]);
  return (
    <>
      <p>
        <Link to={`/alunos/${id}`} className="ap-voltar">
          ← Voltar ao aluno
        </Link>
      </p>
      <Conteudo carga={carga}>
        {({ aluno, an, pedido }) => (
          <EditorAnamnese key={aluno.id} aluno={aluno} registro={an} pedido={pedido} />
        )}
      </Conteudo>
    </>
  );
}

function EditorAnamnese({
  aluno: alunoInicial,
  registro,
  pedido,
}: {
  aluno: Aluno;
  registro: AnamneseRegistro | null;
  pedido: AnamneseRegistro | null;
}) {
  const avisar = useAviso();
  const [form, setForm] = useState<FormAnamnese>(() => formInicial(alunoInicial, registro));
  const [reg, setReg] = useState(registro);
  const regRef = useRef(registro);
  const alunoRef = useRef(alunoInicial);
  const [salvandoTudo, setSalvandoTudo] = useState(false);

  async function gravar(f: FormAnamnese) {
    const novo = await salvarAnamnese(alunoRef.current.id, regRef.current, f);
    regRef.current = novo;
    setReg(novo);
    alunoRef.current = await sincronizarAluno(alunoRef.current, f);
  }
  const auto = useAutoSalvar(form, gravar);

  const navegar = useNavigate();

  /** Normaliza a pressão, grava a anamnese e a avaliação. Devolve o formulário gravado. */
  async function salvarTudo() {
    const { form: f, aviso } = normalizarAnamnese(form);
    if (aviso) {
      setForm(f);
      avisar(aviso);
    }
    await gravar(f);
    const av = await salvarAvaliacaoDoForm(alunoRef.current.id, f);
    await revisar();
    return { f, av };
  }

  /** A anamnese que o aluno enviou passa a revisada (salvar ou gerar a ficha também revisam). */
  async function revisar() {
    if (regRef.current?.status !== 'pendente') return;
    const novo = await marcarRevisada(regRef.current.id);
    regRef.current = novo;
    setReg(novo);
  }

  async function salvar() {
    setSalvandoTudo(true);
    try {
      const { av } = await salvarTudo();
      avisar(
        av ? `Anamnese salva, com a avaliação de ${formatarData(av.data)}.` : 'Anamnese salva.',
        'sucesso',
      );
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    } finally {
      setSalvandoTudo(false);
    }
  }

  async function marcar() {
    setSalvandoTudo(true);
    try {
      await auto.salvarAgora();
      await revisar();
      avisar('Anamnese marcada como revisada.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    } finally {
      setSalvandoTudo(false);
    }
  }

  async function gerarFicha() {
    setSalvandoTudo(true);
    try {
      const { f } = await salvarTudo();
      const { ficha, substituiu, acessoriosTrocados, macro } = await gerarESalvarFicha(
        alunoRef.current.id,
        f,
      );
      const trocas =
        acessoriosTrocados == null
          ? ''
          : acessoriosTrocados === 1
            ? ' 1 acessório trocado nesta ficha.'
            : ` ${acessoriosTrocados} acessórios trocados nesta ficha.`;
      avisar(
        (substituiu
          ? 'Ficha gerada. Ela substituiu a gerada hoje, que não tinha treinos.'
          : 'Ficha gerada e salva como a ficha atual.') +
          trocas +
          (macro ? ' ' + macro : ''),
        'sucesso',
      );
      navegar(`/fichas/${ficha.id}`);
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setSalvandoTudo(false);
    }
  }

  return (
    <>
      <h1 className="ap-titulo">Anamnese de {alunoInicial.nome}</h1>
      <p className="ap-suave">
        {reg
          ? `${NOME_STATUS[reg.status]} · preenchida por ${reg.preenchida_por === 'aluno' ? 'aluno' : 'você'}. `
          : ''}
        Preencha o que tiver; o que mais pesa é a triagem, o perfil e o objetivo. Salva sozinha.
      </p>
      {auto.erro ? <Mensagem tipo="erro">{auto.erro}</Mensagem> : null}
      {pedido ? (
        <Mensagem>
          Você pediu a anamnese ao aluno em {formatarData(pedido.criada_em)} e ele ainda não enviou.
          O que ele preencher chega aqui para você revisar; o que você mudar agora fica na anamnese
          anterior.
        </Mensagem>
      ) : null}
      {reg?.status === 'pendente' ? (
        <div className="ap-mensagem" role="status">
          <p>
            <b>Enviada pelo aluno em {formatarData(reg.atualizado_em)}.</b> Confira as respostas
            (principalmente a triagem e as dores), ajuste o que precisar e gere a ficha. Salvar ou
            gerar a ficha já marca como revisada.
          </p>
          <Botao variante="secundario" onClick={marcar} disabled={salvandoTudo}>
            Marcar como revisada
          </Botao>
        </div>
      ) : null}
      <FormularioAnamnese valor={form} aoMudar={setForm} />
      <div className="ap-barra-acao">
        <ResumoTriagem form={form} />
        <span className="ap-etiqueta" role="status">
          {TEXTO_SITUACAO[auto.situacao]}
        </span>
        <div className="ap-linha-botoes">
          <Botao variante="secundario" onClick={salvar} disabled={salvandoTudo}>
            Salvar com avaliação
          </Botao>
          <Botao onClick={gerarFicha} disabled={salvandoTudo}>
            Gerar ficha
          </Botao>
        </div>
      </div>
    </>
  );
}
