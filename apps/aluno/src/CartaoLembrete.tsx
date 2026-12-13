import { useEffect, useState } from 'react';
import { testarAvisos } from '@apice/core';
import { Botao, Campo, Cartao, Carregando, Mensagem, mensagemDeErro } from '@apice/ui';
import {
  HORA_PADRAO,
  desligarLembrete,
  ligarLembrete,
  mudarHoraLembrete,
  situacaoLembrete,
  type EstadoLembrete,
} from './lembrete';

/** Perfil: lembrete do treino do dia no celular, no horário que o aluno escolhe. */
export function CartaoLembrete({ alunoId }: { alunoId: string }) {
  const [estado, setEstado] = useState<EstadoLembrete | null>(null);
  const [hora, setHora] = useState(HORA_PADRAO);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [recado, setRecado] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    situacaoLembrete()
      .then((e) => {
        if (!vivo) return;
        setEstado(e);
        setHora(e.hora);
      })
      .catch(() => vivo && setEstado({ s: 'desligado', hora: HORA_PADRAO }));
    return () => {
      vivo = false;
    };
  }, []);

  async function fazer(f: () => Promise<EstadoLembrete | void>, texto: string) {
    setOcupado(true);
    setErro(null);
    setRecado(null);
    try {
      const e = await f();
      if (e) setEstado(e);
      if (!e || e.s === 'ligado') setRecado(texto);
    } catch (err) {
      setErro(mensagemDeErro(err));
    }
    setOcupado(false);
  }

  const s = estado?.s;
  return (
    <Cartao titulo="Lembrete de treino">
      <p className="ap-pequeno">
        No dia que tem treino, o celular lembra no horário que você escolher. Se você já registrou o
        treino, ele não avisa.
      </p>
      {!estado ? (
        <Carregando />
      ) : s === 'sem-suporte' ? (
        <Mensagem>
          Este navegador não mostra lembretes. No iPhone, primeiro coloque o app na tela de início
          (Perfil → Instalar o app) e abra por lá. Precisa do iOS 16.4 ou mais novo.
        </Mensagem>
      ) : s === 'bloqueado' ? (
        <Mensagem>
          Os avisos do Ápice estão bloqueados neste aparelho. Libere as notificações nos ajustes do
          celular e abra o app de novo.
        </Mensagem>
      ) : (
        <>
          <Campo
            rotulo="Horário do lembrete"
            type="time"
            step={300}
            value={hora}
            disabled={ocupado}
            onChange={(e) => setHora(e.target.value)}
            onBlur={() => {
              if (s === 'ligado' && hora && hora !== estado.hora)
                fazer(async () => {
                  await mudarHoraLembrete(hora);
                  return { s: 'ligado', hora };
                }, `Pronto: o lembrete agora é às ${hora}.`);
            }}
          />
          {s === 'ligado' ? (
            <div className="ap-linha-botoes">
              <Botao
                disabled={ocupado}
                onClick={() => fazer(testarAvisos, 'Lembrete de teste enviado.')}
              >
                Testar
              </Botao>
              <Botao
                variante="secundario"
                disabled={ocupado}
                onClick={() =>
                  fazer(async () => {
                    await desligarLembrete();
                    return { s: 'desligado', hora };
                  }, 'Lembrete desligado neste aparelho.')
                }
              >
                Desligar
              </Botao>
            </div>
          ) : (
            <Botao
              disabled={ocupado || !hora}
              onClick={() =>
                fazer(() => ligarLembrete(alunoId, hora), `Lembrete ligado para as ${hora}.`)
              }
            >
              Ligar lembrete
            </Botao>
          )}
        </>
      )}
      {recado ? <Mensagem tipo="sucesso">{recado}</Mensagem> : null}
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
    </Cartao>
  );
}
