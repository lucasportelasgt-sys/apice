import { Route, Routes } from 'react-router';
import { NOMES_APPS, sair } from '@apice/core';
import {
  AvisoConfiguracao,
  Botao,
  Carregando,
  Mensagem,
  Pagina,
  TelaLogin,
  useSessao,
} from '@apice/ui';
import { Inicio } from './Inicio';

const TITULO = NOMES_APPS.instrutor;

export function App() {
  const { configurado, carregando, sessao, perfil, erro } = useSessao();

  if (!configurado) return <AvisoConfiguracao titulo={TITULO} />;
  if (carregando) return <Carregando />;
  if (!sessao) return <TelaLogin titulo={TITULO} subtitulo="Área do personal." />;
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
        <p />
        <Botao variante="secundario" onClick={() => sair()}>
          Sair
        </Botao>
      </Pagina>
    );
  }

  return (
    <Routes>
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
