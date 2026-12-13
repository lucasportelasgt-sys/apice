/** Cartão "Reportar problema" do Perfil, igual nos dois apps. */
import { useState } from 'react';
import { enviarFeedback, MAX_FEEDBACK } from '@apice/core';
import { Botao, Cartao, Mensagem } from './componentes';
import { AreaTexto } from './formulario';
import { Janela } from './janela';

export function CartaoReportar({ versao, paraQuem }: { versao: string; paraQuem: string }) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setErro(null);
    setEnviando(true);
    try {
      await enviarFeedback(texto, versao);
      setTexto('');
      setAberta(false);
      setOk(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu para enviar. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Cartao titulo="Reportar problema">
      <p className="ap-pequeno ap-suave">
        Algo travou, sumiu ou ficou estranho? Conte para {paraQuem}.
      </p>
      {ok ? <Mensagem tipo="sucesso">Obrigado! Recebemos o seu relato.</Mensagem> : null}
      <Botao
        variante="secundario"
        onClick={() => {
          setOk(false);
          setErro(null);
          setAberta(true);
        }}
      >
        Reportar problema
      </Botao>
      <Janela
        aberta={aberta}
        titulo="Reportar problema"
        aoFechar={() => setAberta(false)}
        rodape={
          <>
            <Botao onClick={enviar} disabled={enviando || texto.trim().length < 3}>
              {enviando ? 'Enviando…' : 'Enviar'}
            </Botao>
            <Botao variante="secundario" onClick={() => setAberta(false)} disabled={enviando}>
              Cancelar
            </Botao>
          </>
        }
      >
        <AreaTexto
          rotulo="O que aconteceu?"
          rows={5}
          maxLength={MAX_FEEDBACK}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: toquei em Salvar e nada aconteceu."
        />
        <p className="ap-pequeno ap-suave">
          Vai junto a tela em que você está e o modelo do aparelho. Não escreva dados de saúde aqui:
          para dor ou desconforto, use o registro do treino.
        </p>
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      </Janela>
    </Cartao>
  );
}
