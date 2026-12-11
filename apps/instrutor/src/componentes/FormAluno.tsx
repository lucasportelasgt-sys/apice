import { useState, type FormEvent } from 'react';
import type { Aluno } from '@apice/core';
import { Botao, Campo, Janela, Mensagem, Selecao, mensagemDeErro, useAviso } from '@apice/ui';
import { atualizarAluno, criarAluno, type DadosAluno } from '../dados';

/** Janela para cadastrar um aluno novo ou editar os dados básicos. */
export function FormAluno({
  aluno,
  aberta,
  aoFechar,
  aoSalvar,
}: {
  aluno?: Aluno;
  aberta: boolean;
  aoFechar: () => void;
  aoSalvar: (a: Aluno) => void;
}) {
  const avisar = useAviso();
  const [d, setD] = useState<DadosAluno>(() => ({
    nome: aluno?.nome ?? '',
    telefone: aluno?.telefone ?? '',
    nascimento: aluno?.nascimento ?? '',
    sexo: aluno?.sexo ?? null,
    email: aluno?.email ?? '',
    status: aluno?.status ?? 'ativo',
  }));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const mudar = (k: keyof DadosAluno, v: unknown) => setD((x) => ({ ...x, [k]: v }));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!d.nome.trim()) {
      setErro('Informe o nome do aluno.');
      return;
    }
    setSalvando(true);
    setErro(null);
    const limpo: DadosAluno = {
      ...d,
      nome: d.nome.trim(),
      telefone: d.telefone?.trim() || null,
      email: d.email?.trim() || null,
      nascimento: d.nascimento || null,
      sexo: d.sexo || null,
    };
    try {
      const a = aluno ? await atualizarAluno(aluno.id, limpo) : await criarAluno(limpo);
      avisar(aluno ? 'Dados salvos.' : 'Aluno cadastrado.', 'sucesso');
      aoSalvar(a);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Janela
      aberta={aberta}
      titulo={aluno ? 'Editar dados do aluno' : 'Novo aluno'}
      aoFechar={aoFechar}
    >
      <form className="ap-form" onSubmit={salvar}>
        <Campo
          rotulo="Nome"
          value={d.nome}
          onChange={(e) => mudar('nome', e.target.value)}
          autoComplete="off"
          required
        />
        <Campo
          rotulo="WhatsApp (com DDD)"
          type="tel"
          inputMode="tel"
          value={d.telefone ?? ''}
          onChange={(e) => mudar('telefone', e.target.value)}
        />
        <Campo
          rotulo="Data de nascimento"
          type="date"
          value={d.nascimento ?? ''}
          onChange={(e) => mudar('nascimento', e.target.value)}
        />
        <Selecao
          rotulo="Sexo"
          value={d.sexo ?? ''}
          onChange={(e) => mudar('sexo', e.target.value)}
          opcoes={[
            { valor: '', rotulo: 'Não informado' },
            { valor: 'F', rotulo: 'Feminino' },
            { valor: 'M', rotulo: 'Masculino' },
          ]}
        />
        <Campo
          rotulo="E-mail (opcional)"
          type="email"
          value={d.email ?? ''}
          onChange={(e) => mudar('email', e.target.value)}
        />
        {aluno ? (
          <Selecao
            rotulo="Situação"
            value={d.status}
            onChange={(e) => mudar('status', e.target.value)}
            opcoes={[
              ...(aluno.status === 'pendente'
                ? [{ valor: 'pendente', rotulo: 'Esperando você aceitar' }]
                : []),
              { valor: 'ativo', rotulo: 'Ativo' },
              { valor: 'pausado', rotulo: 'Pausado' },
              { valor: 'inativo', rotulo: 'Inativo' },
            ]}
          />
        ) : null}
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
        <Botao type="submit" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar'}
        </Botao>
      </form>
    </Janela>
  );
}
