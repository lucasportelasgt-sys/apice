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

const TITULO = NOMES_APPS.aluno;

export function App() {
  const { configurado, carregando, sessao, perfil, erro } = useSessao();

  if (!configurado) return <AvisoConfiguracao titulo={TITULO} />;
  if (carregando) return <Carregando />;
  if (!sessao) return <TelaLogin titulo={TITULO} subtitulo="Entre para ver o seu treino." />;
  if (erro) {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem tipo="erro">{erro}</Mensagem>
      </Pagina>
    );
  }
  if (perfil !== 'aluno') {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem>
          {perfil === 'instrutor'
            ? 'Esta é uma conta de instrutor. Use o app Ápice Instrutor.'
            : 'Esta conta ainda não está ligada a um professor. Abra o link de convite que ele mandou para você.'}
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
