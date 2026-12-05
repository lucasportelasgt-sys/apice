import { useState } from 'react';
import {
  formatarData,
  registroDoResumo,
  textoRegistro,
  type Aluno,
  type Ficha,
  type NovoRegistro,
  type Registro,
  type RegistroLido,
} from '@apice/core';
import { lerResumoAluno } from '@apice/motor';
import { AreaTexto, Botao, Janela, mensagemDeErro, useAviso } from '@apice/ui';
import { salvarRegistro } from '../dados';

/** Colar a mensagem que o aluno mandou pela página dele: cada treino vira um registro. */
export function JanelaResumo({
  aluno,
  ficha,
  registros,
  aoFechar,
  aoMudar,
}: {
  aluno: Aluno;
  ficha: Ficha;
  registros: Registro[];
  aoFechar: () => void;
  aoMudar: (registros: Registro[]) => void;
}) {
  const avisar = useAviso();
  const [texto, setTexto] = useState('');
  const [lidos, setLidos] = useState<{ regs: NovoRegistro[]; avisos: string[] } | null>(null);
  const [salvando, setSalvando] = useState(false);

  function ler(t = texto) {
    const r = lerResumoAluno(t, ficha.plano) as { regs: RegistroLido[]; avisos: string[] };
    setLidos({
      regs: r.regs.map((x) => registroDoResumo(x, ficha.id, aluno.id)),
      avisos: r.avisos,
    });
  }

  async function salvar() {
    if (!lidos?.regs.length) return;
    setSalvando(true);
    try {
      let lista = [...registros];
      for (const novo of lidos.regs) {
        const reg = await salvarRegistro(novo);
        lista = [reg, ...lista.filter((r) => r.id !== reg.id)];
      }
      aoMudar(lista.sort((a, b) => b.data.localeCompare(a.data)));
      avisar(`${lidos.regs.length} registro(s) do aluno salvos.`, 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setSalvando(false);
    }
  }

  return (
    <Janela
      aberta
      titulo={`Colar resumo · ${aluno.nome}`}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={() => ler()}>
            Ler resumo
          </Botao>
          <Botao onClick={salvar} disabled={salvando || !lidos?.regs.length}>
            Salvar registros
          </Botao>
        </>
      }
    >
      <p className="ap-pequeno">
        Copie a mensagem que o aluno mandou pelo WhatsApp (a que tem as datas e os treinos) e cole
        aqui. Cada treino vira um registro na ficha; o mesmo treino no mesmo dia substitui o
        anterior.
      </p>
      <AreaTexto
        rotulo="Mensagem do aluno"
        rows={8}
        placeholder={
          '30/11 (seg) · Treino A · PSE 7\n- Agachamento livre com barra: 40 kg x 12, 12, 11'
        }
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onPaste={(e) => {
          const t = e.clipboardData.getData('text');
          if (t) setTimeout(() => ler(texto + t), 0);
        }}
      />
      {lidos ? (
        lidos.regs.length ? (
          <>
            <ul className="ap-lista-simples" aria-label="Treinos encontrados">
              {lidos.regs.map((r, i) => (
                <li key={i}>
                  <b>{formatarData(r.data)}</b> · {textoRegistro(r)}
                  {r.nota ? ' · ' + r.nota : ''}
                </li>
              ))}
            </ul>
            {lidos.avisos.map((a, i) => (
              <p key={i} className="ap-suave ap-pequeno">
                {a}
              </p>
            ))}
          </>
        ) : (
          <p className="ap-suave">Nenhum treino encontrado. Confira se colou a mensagem inteira.</p>
        )
      ) : null}
    </Janela>
  );
}
