# Avisos no celular: passo a passo

O celular do instrutor avisa quando um aluno termina a anamnese, mesmo com o app fechado. É grátis e não precisa de senha nem chave. O aviso não leva nome nem dado do aluno.

## 1. Criar as tabelas no Supabase

1. Abra [o arquivo da migração](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261211000300_avisos.sql), selecione tudo (Ctrl+A) e copie (Ctrl+C).
2. No Supabase: **SQL Editor → New query**, cole e clique em **Run**. Deve aparecer "Success".

## 2. Colocar a função no Supabase

1. No Supabase: **Edge Functions → Deploy a new function → Via Editor**.
2. No nome da função, escreva exatamente `avisos`.
3. Apague o código de exemplo. Abra [o código da função](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/functions/avisos/index.ts), copie tudo e cole no lugar.
4. Clique em **Deploy function**.
5. Nos detalhes da função, **desligue** a opção "Verify JWT" e salve. (A própria função confere quem está pedindo.)

## 3. Ligar no celular

1. No celular, abra o **Ápice Instrutor** pelo ícone da tela inicial. No iPhone, só funciona assim (e com iOS 16.4 ou mais novo).
2. **Perfil → Avisos no celular → Ligar avisos** e permita.
3. Feche o app, abra de novo e toque em **Testar aviso**.

Cada aparelho liga o seu.
