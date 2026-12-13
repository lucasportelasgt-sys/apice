import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router';
import { NOMES_APPS, sair } from '@apice/core';
import {
  AvisoConfiguracao,
  Botao,
  Carregando,
  Mensagem,
  Pagina,
  TelaLogin,
  TelaNovaSenha,
  useSessao,
} from '@apice/ui';
import { AceitarConvite } from './AceitarConvite';
import { CadastroPeloLink } from './CadastroPeloLink';
import { codigoDoLink, conviteAtual, esquecerConvite, limparEndereco } from './convite';
import { Inicio } from './Inicio';
import { Perfil } from './Perfil';
import { sincronizarAoVoltarInternet } from './fila';
import { TelaTreino } from './TelaTreino';
import { TelaConvite } from './TelaConvite';

const TITULO = NOMES_APPS.aluno;

// Telas que não são a do dia a dia: carregam só quando abertas (o app abre mais rápido no 4G).
// Sem internet continuam abrindo: o app guarda todas no celular na primeira visita.
const Evolucao = lazy(() => import('./Evolucao').then((m) => ({ default: m.Evolucao })));
const TelaPagamento = lazy(() =>
  import('./TelaPagamento').then((m) => ({ default: m.TelaPagamento })),
);
const TelaTimer = lazy(() => import('./TelaTimer').then((m) => ({ default: m.TelaTimer })));
const TelaAnamnese = lazy(() =>
  import('./TelaAnamnese').then((m) => ({ default: m.TelaAnamnese })),
);

export function App() {
  const { configurado, carregando, sessao, perfil, erro, recarregar, novaSenha } = useSessao();
  const [convite, setConvite] = useState(conviteAtual);
  const [boasVindas, setBoasVindas] = useState(false);

  // Abriu outro link de convite com o app já aberto.
  useEffect(() => {
    const ver = () => setConvite(conviteAtual());
    window.addEventListener('hashchange', ver);
    return () => window.removeEventListener('hashchange', ver);
  }, []);

  // Treinos salvos sem internet vão para o professor quando a conexão voltar.
  const ehAluno = perfil === 'aluno';
  useEffect(() => (ehAluno ? sincronizarAoVoltarInternet() : undefined), [ehAluno]);

  const terminarConvite = useCallback(() => {
    esquecerConvite();
    limparEndereco();
    setConvite(null);
  }, []);

  const aceitou = useCallback(() => {
    terminarConvite();
    setBoasVindas(true);
    recarregar();
  }, [terminarConvite, recarregar]);

  // Conta que já é de aluno (ou de instrutor) não usa o convite guardado.
  // (Ajusta o estado durante a renderização, como o React recomenda; apagar o código é seguro repetir.)
  if (convite && sessao && !carregando && perfil !== null) terminarConvite();

  if (!configurado) return <AvisoConfiguracao titulo={TITULO} />;
  if (carregando) return <Carregando />;
  if (!sessao) {
    if (convite)
      return (
        <TelaConvite key={convite} titulo={TITULO} token={convite} aoDesistir={terminarConvite} />
      );
    return <TelaLogin titulo={TITULO} subtitulo="Entre para ver o seu treino." />;
  }
  if (novaSenha) return <TelaNovaSenha titulo={TITULO} />;
  if (erro) {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem tipo="erro">{erro}</Mensagem>
      </Pagina>
    );
  }
  const codigo = convite ? codigoDoLink(convite) : null;
  if (perfil === null && codigo)
    return (
      <CadastroPeloLink
        titulo={TITULO}
        codigo={codigo}
        aoAceitar={aceitou}
        aoDesistir={terminarConvite}
      />
    );
  if (perfil === null && convite)
    return (
      <AceitarConvite
        titulo={TITULO}
        token={convite}
        aoAceitar={aceitou}
        aoDesistir={terminarConvite}
      />
    );
  // Convite aceito: espera o perfil de aluno chegar.
  if (perfil === null && boasVindas) return <Carregando />;
  if (perfil !== 'aluno') {
    return (
      <Pagina titulo={TITULO}>
        <Mensagem>
          {perfil === 'instrutor'
            ? 'Esta é uma conta de instrutor. Use o app Ápice Instrutor.'
            : 'Esta conta ainda não está ligada a um professor. Abra o link que ele mandou para você.'}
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
    <Suspense fallback={<Carregando />}>
      <Routes>
        <Route path="/anamnese" element={<TelaAnamnese />} />
        <Route path="/pagamento" element={<TelaPagamento />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/treino/:data/:tipo" element={<TelaTreino />} />
        <Route path="/timer" element={<TelaTimer />} />
        <Route path="/evolucao" element={<Evolucao />} />
        <Route path="*" element={<Inicio boasVindas={boasVindas} />} />
      </Routes>
    </Suspense>
  );
}
