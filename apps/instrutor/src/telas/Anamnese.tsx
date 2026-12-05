import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  formVazio,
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
  gerarESalvarFicha,
  obterAluno,
  salvarAnamnese,
  salvarAvaliacaoDoForm,
  sincronizarAluno,
  ultimaAnamnese,
} from '../dados';

/** Anamnese inicial: a gravada (completada com os campos novos) ou uma em branco com o cadastro. */
export function formInicial(aluno: Aluno, an: AnamneseRegistro | null): FormAnamnese {
  if (an) return { ...formVazio(), ...an.dados };
  return {
    ...formVazio(),
    nome: aluno.nome,
    telefone: aluno.telefone ?? '',
    nascimento: aluno.nascimento ?? '',
    sexo: (aluno.sexo ?? '') as 'M',
  };
}

const NOME_STATUS: Record<AnamneseRegistro['status'], string> = {
  rascunho: 'O aluno ainda está preenchendo',
  pendente: 'Pendente de revisão',
  revisada: 'Revisada',
};

export function Anamnese() {
  const { id = '' } = useParams();
  const carga = useCarregar(async () => {
    const [aluno, an] = await Promise.all([obterAluno(id), ultimaAnamnese(id)]);
    return { aluno, an };
  }, [id]);
  return (
    <>
      <p>
        <Link to={`/alunos/${id}`} className="ap-voltar">
          ← Voltar ao aluno
        </Link>
      </p>
      <Conteudo carga={carga}>
        {({ aluno, an }) => <EditorAnamnese key={aluno.id} aluno={aluno} registro={an} />}
      </Conteudo>
    </>
  );
}

function EditorAnamnese({
  aluno: alunoInicial,
  registro,
}: {
  aluno: Aluno;
  registro: AnamneseRegistro | null;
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
    return { f, av };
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

  async function gerarFicha() {
    setSalvandoTudo(true);
    try {
      const { f } = await salvarTudo();
      const { ficha, substituiu } = await gerarESalvarFicha(alunoRef.current.id, f);
      avisar(
        substituiu
          ? 'Ficha gerada. Ela substituiu a gerada hoje, que não tinha treinos.'
          : 'Ficha gerada e salva como a ficha atual.',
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
