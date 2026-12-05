import { useState } from 'react';
import { sair } from '@apice/core';
import { Botao, Cartao, Conteudo, mensagemDeErro, useAviso, useCarregar } from '@apice/ui';
import { meuPerfilInstrutor, montarBackup, nomeArquivoBackup, resumoBackup } from '../dados';
import { baixarArquivo } from '../exportar/arquivo';

export function Perfil() {
  const perfil = useCarregar(() => meuPerfilInstrutor(), []);
  return (
    <>
      <h1 className="ap-titulo">Perfil</h1>
      <Conteudo carga={perfil}>
        {(p) => (
          <Cartao titulo={p.nome}>
            <p className="ap-suave">Os dados da marca e o logo entram na etapa 1.13.</p>
          </Cartao>
        )}
      </Conteudo>
      <CartaoBackup />
      <Botao variante="secundario" onClick={() => sair()}>
        Sair
      </Botao>
      <p className="ap-suave ap-pequeno">Versão do app: {__VERSAO_APP__}</p>
    </>
  );
}

function CartaoBackup() {
  const avisar = useAviso();
  const [preparando, setPreparando] = useState(false);

  async function exportar() {
    setPreparando(true);
    try {
      const b = await montarBackup();
      baixarArquivo(
        nomeArquivoBackup(),
        new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }),
      );
      avisar(
        `Backup com ${resumoBackup(b)}. Guarde em local seguro: tem dados de saúde.`,
        'sucesso',
      );
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setPreparando(false);
  }

  return (
    <Cartao titulo="Backup dos seus dados">
      <p className="ap-pequeno">
        Baixa um arquivo (JSON) com tudo o que está na sua conta: alunos, anamneses, avaliações,
        fichas, treinos registrados, pagamentos, modelos e vídeos.
      </p>
      <p className="ap-pequeno">
        <b>Cuidado:</b> o arquivo tem dados de saúde dos alunos, que a LGPD trata como sensíveis.
        Guarde num lugar só seu (não mande em grupos nem deixe em computador compartilhado).
      </p>
      <Botao onClick={exportar} disabled={preparando}>
        {preparando ? 'Preparando…' : 'Exportar backup'}
      </Botao>
    </Cartao>
  );
}
