# Fase 3: Lembretes e Strava (nova conversa, depois da Fase 2)

Leia o `CLAUDE.md`, o `docs/ESTADO.md` e esta fase. Entre no modo de planejamento e espere o meu "ok". **Tudo no plano gratuito.** Me avise antes de qualquer custo.

## 1. Lembrete de treino (notificação no celular)
- Use web push com chaves VAPID. A chave privada fica só nos segredos do Supabase.
- O aluno ativa no Perfil e escolhe o horário. Salve a inscrição numa tabela `push_inscricoes`, com RLS.
- Uma Edge Function com cron, a cada 15 minutos, manda o lembrete aos alunos que têm treino previsto naquele horário (pelo `treinoDoDia`) e ainda não registraram. Exemplo de texto: "Hoje é Treino A — Circuito. Bora?".
- Também avisar o instrutor quando chegar um alerta de dor (opcional, ligado no perfil dele).
- **iPhone**: só recebe push com o app instalado na tela inicial (iOS 16.4 ou mais novo). Mostre essa instrução na tela.
- Teste com o meu celular e escreva em `docs/push.md` como renovar as chaves.

## 2. Strava
- OAuth do Strava pela Edge Function `strava-auth`. O client secret fica só nos segredos do Supabase.
- Tabela `strava_conexoes`: os tokens ficam só no servidor e o aluno não lê.
- A Edge Function `strava-sync` busca as atividades de corrida dos últimos dias, pelo botão "Sincronizar" e por cron diário.
- Cada corrida vira uma sugestão de registro no dia certo, com km, tempo, ritmo médio e frequência cardíaca média, se houver. O aluno confirma na aba Corrida.
- Opcional: usar o webhook do Strava para chegar na hora.
- Me passe o passo a passo para leigo de criar o app no Strava (developers) e as URLs de retorno.
- Respeitar os termos da API: mostrar "Powered by Strava" e permitir desconectar e apagar os dados.

## 3. Ajustes finais
- Relatório mensal automático: no dia 1º, o app do instrutor mostra "relatórios do mês prontos para enviar".
- Revisão de desempenho:
  - carregamento rápido no 4G;
  - imagens leves;
  - o app abre offline depois da primeira visita.

## Pronto quando
- Recebo o lembrete no Android, e no iPhone com o app instalado.
- Uma corrida feita com o Strava aparece como sugestão no app do aluno e, depois de confirmada, no app do instrutor.
- Os documentos estão atualizados e os testes passam.
