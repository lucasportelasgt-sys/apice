import { lazy, Suspense } from 'react';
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

const TITULO = NOMES_APPS.instrutor;

// Telas abertas só de vez em quando: carregam quando abertas (o app abre mais rápido no 4G).
// Sem internet continuam abrindo: o app guarda todas no celular na primeira visita.
const Anamnese = lazy(() => import('./telas/Anamnese').then((m) => ({ default: m.Anamnese })));
const Ficha = lazy(() => import('./telas/Ficha').then((m) => ({ default: m.Ficha })));
const Biblioteca = lazy(() =>
  import('./telas/Biblioteca').then((m) => ({ default: m.Biblioteca })),
);
const Modelos = lazy(() => import('./telas/Modelos').then((m) => ({ default: m.Modelos })));
const Perfil = lazy(() => import('./telas/Perfil').then((m) => ({ default: m.Perfil })));
const Aluno = lazy(() => import('./telas/Aluno').then((m) => ({ default: m.Aluno })));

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
      <Suspense fallback={<Carregando />}>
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
      </Suspense>
    </ProvedorAvisos>
  );
}
