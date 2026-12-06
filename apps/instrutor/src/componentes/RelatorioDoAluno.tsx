import { useMemo, useState } from 'react';
import {
  hojeISO,
  limitesDoMes,
  mesesRecentes,
  nomeDoMes,
  relatorioMensal,
  type Aluno,
  type Avaliacao,
  type Ficha,
  type Registro,
} from '@apice/core';
import { AreaTexto, Botao, Selecao, mensagemDeErro, useAviso } from '@apice/ui';
import { listarComentarios } from '../dados/painel';
import { baixarArquivo, compartilharArquivo, podeCompartilhar } from '../exportar/arquivo';
import { carregarLogo } from '../exportar/identidade';
import { slug } from '../exportar/texto';
import { linkWhats } from '../util';
import { nomeDoItem } from './Graficos';

/** Mês sugerido: o anterior nos primeiros 10 dias do mês (fechamento), senão o atual. */
export function mesSugerido(hoje: string): string {
  const [atual, anterior] = mesesRecentes(hoje, 2);
  return Number(hoje.slice(8, 10)) <= 10 ? anterior : atual;
}

/** Cartão "Relatório mensal": escolhe o mês, confere o resumo, edita os próximos passos e gera o PDF. */
export function RelatorioDoAluno({
  aluno,
  fichas,
  registros,
  avaliacoes,
  marca,
  assinatura,
  logoUrl,
}: {
  aluno: Aluno;
  fichas: Ficha[];
  registros: Registro[];
  avaliacoes: Avaliacao[];
  marca: string;
  assinatura?: string;
  logoUrl?: string | null;
}) {
  const avisar = useAviso();
  const hoje = hojeISO();
  const [mes, setMes] = useState(() => mesSugerido(hoje));
  const base = useMemo(
    () => relatorioMensal({ mes, hoje, fichas, registros, avaliacoes, nomeDe: nomeDoItem }),
    [mes, hoje, fichas, registros, avaliacoes],
  );
  const [proximos, setProximos] = useState(() => base.proximos.join('\n'));
  const [gerando, setGerando] = useState<'baixar' | 'whats' | null>(null);
  const f = base.frequencia;

  function trocarMes(m: string) {
    setMes(m);
    const r = relatorioMensal({ mes: m, hoje, fichas, registros, avaliacoes, nomeDe: nomeDoItem });
    setProximos(r.proximos.join('\n'));
  }

  async function gerar(como: 'baixar' | 'whats') {
    setGerando(como);
    try {
      const { inicio, fim } = limitesDoMes(mes);
      const ids = registros.filter((r) => r.data >= inicio && r.data <= fim).map((r) => r.id);
      const [comentarios, logo, pdf] = await Promise.all([
        listarComentarios(ids),
        carregarLogo(logoUrl),
        import('../exportar/relatorio'),
      ]);
      const rel = {
        ...relatorioMensal({
          mes,
          hoje,
          fichas,
          registros,
          avaliacoes,
          comentarios,
          nomeDe: nomeDoItem,
        }),
        proximos: proximos
          .split('\n')
          .map((l) => l.replace(/^\s*[-•]\s*/, '').trim())
          .filter(Boolean),
      };
      const doc = pdf.montarPdfRelatorio(rel, { aluno: aluno.nome, marca, assinatura, logo });
      const blob = doc.output('blob');
      const nome = `Relatorio_${slug(aluno.nome)}_${mes}.pdf`;
      if (como === 'baixar') {
        baixarArquivo(nome, blob);
        avisar('PDF pronto: ' + nome, 'sucesso');
      } else {
        const texto = pdf.textoRelatorio(rel, { aluno: aluno.nome, marca, assinatura });
        if (podeCompartilhar(nome, blob)) {
          const ok = await compartilharArquivo(nome, blob, texto);
          if (!ok) avisar('Envio cancelado.', 'info');
        } else {
          // Computador: baixa o PDF e abre a conversa com o texto; é só anexar o arquivo.
          baixarArquivo(nome, blob);
          window.open(linkWhats(aluno.telefone, texto), '_blank', 'noopener');
          avisar('PDF baixado. Anexe o arquivo na conversa do WhatsApp que abriu.', 'sucesso');
        }
      }
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setGerando(null);
  }

  return (
    <>
      <Selecao
        rotulo="Mês"
        value={mes}
        onChange={(e) => trocarMes(e.target.value)}
        opcoes={mesesRecentes(hoje, 6).map((m) => ({ valor: m, rotulo: nomeDoMes(m) }))}
      />
      <ul className="ap-lista-simples ap-pequeno" aria-label="Resumo do mês">
        <li>
          Frequência:{' '}
          <b>
            {f.pct == null ? 'sem treino previsto' : `${f.pct}% (${f.feitos} de ${f.previstos})`}
          </b>{' '}
          · {f.diasTreinados} dia{f.diasTreinados === 1 ? '' : 's'} com treino
        </li>
        <li>
          Avaliação:{' '}
          {base.medidas ? `sim (${base.medidas.itens.length} medidas)` : 'nenhuma no mês'}
        </li>
        <li>
          Cargas: {base.cargas.length ? base.cargas.map((c) => c.nome).join(', ') : 'nenhuma'}
        </li>
        {base.corrida ? (
          <li>
            Corrida: {base.corrida.treinos} · {String(base.corrida.km).replace('.', ',')} km
          </li>
        ) : null}
        <li>
          Esforço médio: {base.pse ? String(base.pse.media).replace('.', ',') : 'sem registro'} ·
          Dores: {base.dores.length ? base.dores.map((d) => d.regiao).join(', ') : 'nenhuma'}
        </li>
      </ul>
      <AreaTexto
        rotulo="Próximos passos (um por linha)"
        rows={4}
        value={proximos}
        onChange={(e) => setProximos(e.target.value)}
      />
      <div className="ap-linha-botoes">
        <Botao onClick={() => gerar('whats')} disabled={!!gerando}>
          {gerando === 'whats' ? 'Gerando…' : 'Enviar pelo WhatsApp'}
        </Botao>
        <Botao variante="secundario" onClick={() => gerar('baixar')} disabled={!!gerando}>
          {gerando === 'baixar' ? 'Gerando…' : 'Baixar PDF'}
        </Botao>
      </div>
    </>
  );
}
