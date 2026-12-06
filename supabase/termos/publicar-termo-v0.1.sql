-- Ápice: publica o termo de consentimento versão 0.1 (provisória).
--
-- Rode no SQL Editor do Supabase DEPOIS de ler o texto em docs/termo-v0.1.md.
-- O texto abaixo é igual ao do docs/termo-v0.1.md (um teste confere).
-- Pode rodar de novo sem problema: se a versão 0.1 já existir, nada muda.
-- Depois de publicado, não altere o texto: para mudar, publique uma versão nova
-- (os alunos aceitam a versão nova antes de mandar dados de saúde).

insert into public.termos (versao, texto)
values ('0.1', $termo$## Termo de consentimento: uso dos seus dados no Ápice

Versão 0.1 (provisória)

Este termo explica, de forma simples, quais dados seus o Ápice guarda, para quê, quem pode ver e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).

## Quem cuida dos seus dados

- O seu professor (instrutor), que convidou você para o app, é o responsável pelos seus dados. O nome dele aparece acima deste termo.
- O Ápice é o aplicativo que o professor usa para montar e acompanhar o seu treino. Os dados ficam guardados no Supabase, um serviço de banco de dados na internet, em servidores no Brasil (São Paulo).

## Quais dados guardamos

- Cadastro: nome, data de nascimento, sexo, telefone e e-mail.
- Saúde (dado sensível): respostas do questionário de prontidão para atividade física (PAR-Q+), doenças, remédios, dores, lesões, cirurgias, gestação e pós-parto, pressão arterial, frequência cardíaca, peso, altura e medidas.
- Treino: fichas, cargas, repetições, esforço percebido, dores relatadas, corridas e comentários.

## Para que usamos

- Montar um treino seguro e adequado a você.
- Saber quando é preciso liberação médica antes de treinar.
- Acompanhar a sua evolução e ajustar o treino.

Os seus dados não são vendidos, não são usados para propaganda e não são passados a outras pessoas, a não ser quando a lei obrigar.

## Quem pode ver

- Você e o seu professor. Outros professores e outros alunos não veem os seus dados.
- Se você ou o seu professor gerar um PDF, uma imagem ou um link do treino, quem receber esse material verá o que estiver nele.

## Por quanto tempo

Enquanto você for aluno do seu professor. Depois disso, você pode pedir que os dados sejam apagados, a não ser aqueles que a lei mande guardar.

## Os seus direitos

Você pode, a qualquer momento e sem custo:

- saber quais dados seus estão guardados e receber uma cópia;
- corrigir dados errados ou desatualizados;
- pedir que os dados sejam apagados;
- retirar este consentimento.

Para isso, fale com o seu professor. Retirar o consentimento não desfaz o que já foi feito, mas, sem ele, o professor não pode usar os seus dados de saúde para montar o treino.

## Importante

- O Ápice e o questionário não substituem a consulta médica. Se responder "sim" a alguma pergunta do PAR-Q+, procure um médico antes de treinar.
- Responda com a verdade: informações erradas podem tornar o treino inseguro.
- Se algo mudar na sua saúde (dor nova, gestação, remédio novo, cirurgia), avise o seu professor.
- Se você tem menos de 18 anos, este termo deve ser aceito junto com o seu pai, mãe ou responsável.

## Consentimento

Ao marcar "Li e concordo" e tocar em "Aceitar e continuar", você declara que leu este termo e concorda, de forma livre e informada, que os seus dados, inclusive os de saúde, sejam usados como descrito acima.$termo$)
on conflict (versao) do nothing;

select versao, publicado_em, length(texto) as letras from public.termos order by publicado_em desc;
