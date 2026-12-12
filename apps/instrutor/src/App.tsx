import { Route, Routes } from 'react-router';
import { NOMES_APPS, sair } from '@apice/core';
import {
  AvisoConfiguracao,
  Botao,
  Carregando,
  Mensagem,
  Pagina,
  ProvedorAvisos,
  TelaLogin,
  TelaNovaSenha,
  useSessao,
} from '@apice/ui';
import { Estrutura } from './Estrutura';
import { Hoje } from './telas/Hoje';
import { Alunos } from './telas/Alunos';
import { Aluno } from './telas/Aluno';
import { Anamnese } from './telas/Anamnese';
import { Ficha } from './telas/Ficha';
import { Biblioteca } from './telas/Biblioteca';
import { Modelos } from './telas/Modelos';
import { Perfil } from './telas/Perfil';

const TITULO = NOMES_APPS.instrutor;

export function App() {
  const { configurado, carregando, sessao, perfil, erro, novaSenha } = useSessao();

  if (!configurado) return <AvisoConfiguracao titulo={TITULO} />;
  if (carregando) return <Carregando />;
  if (!sessao) return <TelaLogin titulo={TITULO} subtitulo="Área do personal." />;
  if (novaSenha) return <TelaNovaSenha titulo={TITULO} />;
  if (erro) {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem tipo="erro">{erro}</Mensagem>
      </Pagina>
    );
  }
  if (perfil !== 'instrutor') {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem>
          Esta conta não é de instrutor. Se você é aluno, use o app <b>Ápice Aluno</b>.
        </Mensagem>
        {sessao.user.email ? (
          <p className="ap-pequeno ap-suave">
            Você entrou como <b>{sessao.user.email}</b>. Para usar outra conta, toque em Sair.
          </p>
        ) : null}
        <p />
        <Botao variante="secundario" onClick={() => sair()}>
          Sair
        </Botao>
      </Pagina>
    );
  }

  return (
    <ProvedorAvisos>
      <Routes>
        <Route element={<Estrutura />}>
          <Route index element={<Hoje />} />
          <Route path="alunos" element={<Alunos />} />
          <Route path="alunos/:id" element={<Aluno />} />
          <Route path="alunos/:id/anamnese" element={<Anamnese />} />
          <Route path="fichas/:id" element={<Ficha />} />
          <Route path="biblioteca" element={<Biblioteca />} />
          <Route path="modelos" element={<Modelos />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="*" element={<Hoje />} />
        </Route>
      </Routes>
    </ProvedorAvisos>
  );
}
