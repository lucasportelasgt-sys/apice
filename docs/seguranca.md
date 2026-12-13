# Segurança do Ápice

## Revisão da Fase 4 (13/12/2026)

O que foi conferido:

- **Todas as tabelas** têm RLS (regras de acesso) ligado e pelo menos uma regra. Um teste confere isso sozinho a cada mudança (`supabase/testes/dois_instrutores.sql`).
- **Dois instrutores de teste (J e K) e um aluno de cada**: cada um tenta ver, alterar, apagar e gravar no lado do outro, em todas as tabelas (alunos, fichas, registros, anamneses, pagamentos, Pix, assinaturas, preços, link público, avisos, lembretes, relatos, logos). Tudo é recusado, e quem não entrou na conta não vê nada.
- **Funções do banco**: só `ver_link_publico` abre sem login e mostra apenas nome, marca e logo. As outras exigem login e conferem quem está pedindo. Todas têm `search_path` fixo.
- **Funções do Supabase** (`avisos` e `mercado-pago`):
  - as chaves secretas ficam só nos segredos do Supabase;
  - o valor cobrado vem do banco, não do celular;
  - o status do pagamento é conferido no próprio Mercado Pago.
- **Avisos**: não levam nome nem dado de saúde, e o texto vai criptografado.

**Corrigido nesta revisão** (migração `20261213000200_seguranca.sql`): o instrutor conseguia ligar um cadastro de aluno direto à conta de outra pessoa, sem passar pelo convite. Agora a conta só se liga pelo convite ou pelo link público.

**Conhecido e aceito por enquanto**: qualquer pessoa pode chamar a função `avisos` com `{"acao":"rodar"}`, e é assim que o relógio funciona. Isso não manda aviso a mais: cada lembrete sai uma vez por dia e cada alerta de dor, uma vez só. O único efeito seria gastar a cota grátis de chamadas do Supabase (500 mil por mês). Se um dia isso acontecer, dá para pôr uma senha no relógio.

## Passo a passo para você: os assistentes do Supabase

O Supabase tem dois assistentes que olham o banco de verdade. Só você tem acesso a eles.

1. Rode a migração [20261213000200_seguranca.sql](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261213000200_seguranca.sql) (SQL Editor → New query → colar → Run).
2. No menu da esquerda do Supabase, abra **Advisors → Security Advisor**.
3. Clique em **Rerun linter** (ou **Refresh**) e espere.
4. Tire um print da lista (ou copie os títulos em vermelho e amarelo) e me mande aqui no chat.
5. Faça o mesmo em **Advisors → Performance Advisor**.

**O que é normal aparecer** (não precisa se preocupar):

- "Leaked password protection disabled" (proteção contra senha vazada). Ela só existe no plano pago do Supabase.
- Avisos de "extension in public" sobre `pg_net`, se aparecer: é a extensão do relógio dos avisos.
- No Performance Advisor, "unused index" (índice sem uso): é normal com poucos alunos.

Qualquer outro item, me mande que eu explico e corrijo.

## Regras que valem sempre

- Nunca coloque no repositório dados reais de alunos nem chaves secretas.
- A chave "service role" e o Access Token do Mercado Pago ficam só nos segredos do Supabase.
- Toda tabela nova precisa de RLS e de um teste em `supabase/testes/`: o `npm test` falha se faltar.
