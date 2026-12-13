# Avisos no celular: passo a passo

O celular avisa, mesmo com o app fechado:

- **você (instrutor)**: quando um aluno termina a anamnese e quando um aluno registra dor;
- **o aluno**: lembrete do treino do dia no horário que ele escolher ("Hoje é Treino A. Bora?"). Se ele já registrou o treino, ou se o dia é de descanso, não vem nada.

É grátis e não precisa de senha nem chave. Os avisos não levam nome do aluno nem dado de saúde.

## 1. Criar as tabelas no Supabase (duas migrações)

Faça uma de cada vez: abra o arquivo, selecione tudo (Ctrl+A), copie (Ctrl+C), cole no Supabase em **SQL Editor → New query** e clique em **Run**. Deve aparecer "Success".

1. [Migração dos avisos](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261211000300_avisos.sql) (pule se já rodou).
2. [Migração dos lembretes](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261212000100_lembretes.sql).

## 2. Ligar o relógio (a cada 5 minutos)

Do mesmo jeito: copie [este arquivo](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/agendar/avisos-a-cada-5-min.sql), cole numa **New query** e clique em **Run**. O endereço do seu projeto já está dentro.

## 3. Colocar (ou atualizar) a função no Supabase

O arquivo é grande porque leva o motor junto (para saber o treino de cada dia). É normal.

- **Se a função `avisos` ainda não existe:** **Edge Functions → Deploy a new function → Via Editor**, nome exatamente `avisos`.
- **Se já existe:** **Edge Functions → avisos → Code**.

Nos dois casos:

1. Apague todo o código que está lá. Abra [o código da função](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/functions/avisos/index.ts), copie tudo e cole no lugar.
2. Clique em **Deploy function** (ou **Deploy updates**).
3. Nos detalhes da função, confira que a opção **Verify JWT** está **desligada**. (A própria função confere quem está pedindo.)

## 4. Ligar no celular

1. Abra o **Ápice Instrutor** pelo ícone da tela inicial. No iPhone, só funciona assim (e com iOS 16.4 ou mais novo).
2. **Perfil → Avisos no celular → Ligar avisos** e permita. A opção "Avisar também quando um aluno registrar dor" já vem marcada.
3. Toque em **Testar aviso**.
4. Se você já tinha ligado os avisos antes, abra o Perfil uma vez: o app completa sozinho o que falta para os avisos virem com texto.

**Aluno:** no Ápice Aluno, **Perfil → Lembrete de treino**, escolhe o horário e toca em **Ligar lembrete**, depois em **Testar**. Cada aparelho liga o seu.

## Se não chegar

- Confira que o celular não está em "Não perturbe" e que as notificações do app estão permitidas.
- No Supabase, **Edge Functions → avisos → Logs** mostra os erros.
- No SQL Editor, `select status_code, content, created from net._http_response order by created desc limit 5;` mostra se o relógio está chamando a função (status 200).

## Para quem mexe no código

A fonte da função está em `supabase/funcoes-fonte/avisos.ts`. Depois de mudar, rode `npm run funcoes -w supabase` para gerar `supabase/functions/avisos/index.ts` (um teste avisa se esquecer) e publique de novo pelo passo 3.
