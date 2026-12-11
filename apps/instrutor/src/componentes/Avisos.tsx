import { useState } from 'react';
import {
  Botao,
  Cartao,
  Conteudo,
  Mensagem,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import {
  desligarAvisos,
  ligarAvisos,
  situacaoAvisos,
  testarAviso,
  type SituacaoAvisos,
} from '../dados';

/** Perfil: liga a notificação no celular quando um aluno envia a anamnese. */
export function CartaoAvisos() {
  const avisar = useAviso();
  const carga = useCarregar(async () => ({ s: await situacaoAvisos() }), []);
  const [ocupado, setOcupado] = useState(false);

  async function fazer(f: () => Promise<SituacaoAvisos | void>, texto: string) {
    setOcupado(true);
    try {
      const s = await f();
      if (s) carga.setDados(() => ({ s }));
      if (!s || s === 'ligado') avisar(texto, 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setOcupado(false);
  }

  return (
    <Cartao titulo="Avisos no celular">
      <p className="ap-pequeno">
        O celular avisa quando um aluno termina a anamnese, mesmo com o app fechado.
      </p>
      <Conteudo carga={carga}>
        {({ s }) =>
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
                    carga.setDados(() => ({ s: 'desligado' as SituacaoAvisos }));
                  }, 'Avisos desligados neste aparelho.')
                }
              >
                Desligar avisos
              </Botao>
            </div>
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
