import { useState } from 'react';
import {
  Botao,
  Cartao,
  Conteudo,
  Marcacao,
  Mensagem,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import {
  avisoDeDor,
  desligarAvisos,
  ligarAvisos,
  situacaoAvisos,
  testarAviso,
  type EstadoAvisos,
} from '../dados';

/** Perfil: notificação no celular quando um aluno envia a anamnese ou registra dor. */
export function CartaoAvisos() {
  const avisar = useAviso();
  const carga = useCarregar(situacaoAvisos, []);
  const [ocupado, setOcupado] = useState(false);

  async function fazer(f: () => Promise<EstadoAvisos | void>, texto: string) {
    setOcupado(true);
    try {
      const e = await f();
      if (e) carga.setDados(() => e);
      if (!e || e.s === 'ligado') avisar(texto, 'sucesso');
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
    setOcupado(false);
  }

  return (
    <Cartao titulo="Avisos no celular">
      <p className="ap-pequeno">
        O celular avisa quando um aluno termina a anamnese, mesmo com o app fechado. O aviso não
        mostra o nome do aluno.
      </p>
      <Conteudo carga={carga}>
        {({ s, dor }) =>
          s === 'sem-suporte' ? (
            <Mensagem>
              Este navegador não mostra avisos. No iPhone, primeiro coloque o app na tela de início
              e abra por lá.
            </Mensagem>
          ) : s === 'bloqueado' ? (
            <Mensagem>
              Os avisos estão bloqueados neste aparelho. Libere as notificações do Ápice nos ajustes
              do celular e abra o app de novo.
            </Mensagem>
          ) : s === 'ligado' ? (
            <>
              <Marcacao
                rotulo="Avisar também quando um aluno registrar dor"
                checked={dor}
                disabled={ocupado}
                onChange={(e) => {
                  const ligado = e.target.checked;
                  carga.setDados(() => ({ s, dor: ligado }));
                  fazer(
                    async () => {
                      try {
                        await avisoDeDor(ligado);
                      } catch (err) {
                        carga.setDados(() => ({ s, dor: !ligado }));
                        throw err;
                      }
                    },
                    ligado ? 'Aviso de dor ligado.' : 'Aviso de dor desligado.',
                  );
                }}
              />
              <div className="ap-linha-botoes">
                <Botao
                  disabled={ocupado}
                  onClick={() => fazer(testarAviso, 'Aviso de teste enviado.')}
                >
                  Testar aviso
                </Botao>
                <Botao
                  variante="secundario"
                  disabled={ocupado}
                  onClick={() =>
                    fazer(async () => {
                      await desligarAvisos();
                      return { s: 'desligado', dor };
                    }, 'Avisos desligados neste aparelho.')
                  }
                >
                  Desligar avisos
                </Botao>
              </div>
            </>
          ) : (
            <Botao
              disabled={ocupado}
              onClick={() => fazer(ligarAvisos, 'Avisos ligados neste aparelho.')}
            >
              Ligar avisos
            </Botao>
          )
        }
      </Conteudo>
    </Cartao>
  );
}
