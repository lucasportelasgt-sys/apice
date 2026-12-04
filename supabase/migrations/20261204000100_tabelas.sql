-- Ápice: tabelas.
-- Regras de acesso (RLS) ficam em 20261204000200_regras_de_acesso.sql.
-- Gatilhos ficam em 20261204000300_gatilhos.sql.

-- ---------------- Instrutores ----------------
-- Um instrutor é um usuário do login (auth.users). Não há cadastro livre:
-- a linha é criada pelo administrador (veja docs/supabase.md).
create table public.instrutores (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null check (char_length(nome) between 1 and 120),
  nome_marca  text check (char_length(nome_marca) <= 120),
  whatsapp    text check (char_length(whatsapp) <= 30),
  cref        text check (char_length(cref) <= 30),
  logo_url    text check (logo_url ~ '^https://'),
  criado_em   timestamptz not null default now()
);

-- ---------------- Alunos ----------------
create table public.alunos (
  id            uuid primary key default gen_random_uuid(),
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  -- Fica nulo até o aluno aceitar o convite e criar a conta.
  user_id       uuid unique references auth.users (id) on delete set null,
  nome          text not null check (char_length(nome) between 1 and 120),
  nascimento    date,
  sexo          text check (sexo in ('M', 'F')),
  telefone      text check (char_length(telefone) <= 30),
  email         text check (char_length(email) <= 200),
  status        text not null default 'ativo' check (status in ('ativo', 'pausado', 'inativo')),
  perfis        text[] not null default '{}',
  -- { plano, valor, dia_vencimento }
  financeiro    jsonb not null default '{}',
  -- Dados do app atual que ainda não têm coluna própria (ex.: paginaAluno).
  extras        jsonb not null default '{}',
  criado_em     timestamptz not null default now()
);
create index alunos_instrutor_idx on public.alunos (instrutor_id);

-- ---------------- Convites ----------------
create table public.convites (
  token         text primary key default encode(sha256((gen_random_uuid()::text || gen_random_uuid()::text)::bytea), 'hex'),
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  email         text check (char_length(email) <= 200),
  criado_em     timestamptz not null default now(),
  expira_em     timestamptz not null default now() + interval '7 days',
  usado_em      timestamptz,
  usado_por     uuid references auth.users (id) on delete set null
);
create index convites_aluno_idx on public.convites (aluno_id);

-- ---------------- Termo de consentimento (LGPD) ----------------
create table public.termos (
  versao        text primary key,
  texto         text not null,
  publicado_em  timestamptz not null default now()
);

create table public.consentimentos (
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  termo_versao  text not null references public.termos (versao),
  aceito_em     timestamptz not null default now(),
  aceito_por    uuid references auth.users (id) on delete set null,
  primary key (aluno_id, termo_versao)
);

-- ---------------- Anamneses ----------------
create table public.anamneses (
  id              uuid primary key default gen_random_uuid(),
  aluno_id        uuid not null references public.alunos (id) on delete cascade,
  preenchida_por  text not null check (preenchida_por in ('aluno', 'instrutor')),
  dados           jsonb not null default '{}',
  parq            jsonb,
  -- 'rascunho': o aluno ainda está preenchendo; 'pendente': falta o instrutor revisar.
  status          text not null default 'pendente' check (status in ('rascunho', 'pendente', 'revisada')),
  criada_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  revisada_em     timestamptz
);
create index anamneses_aluno_idx on public.anamneses (aluno_id);

-- ---------------- Avaliações ----------------
create table public.avaliacoes (
  id        uuid primary key default gen_random_uuid(),
  aluno_id  uuid not null references public.alunos (id) on delete cascade,
  data      date not null,
  peso      numeric(5, 1) check (peso > 0 and peso < 500),
  cintura   numeric(5, 1) check (cintura > 0 and cintura < 300),
  pa_s      smallint check (pa_s between 50 and 300),
  pa_d      smallint check (pa_d between 30 and 200),
  fc_rep    smallint check (fc_rep between 20 and 250),
  testes    jsonb not null default '{}',
  rm        jsonb not null default '{}',
  criado_em timestamptz not null default now()
);
create index avaliacoes_aluno_idx on public.avaliacoes (aluno_id, data);

-- ---------------- Fichas ----------------
-- Prescrição de um ciclo. Uma ficha ativa por aluno; as outras ficam no histórico.
create table public.fichas (
  id             uuid primary key default gen_random_uuid(),
  aluno_id       uuid not null references public.alunos (id) on delete cascade,
  instrutor_id   uuid not null references public.instrutores (id) on delete cascade,
  criada_em      timestamptz not null default now(),
  inicio         date not null,
  semanas        smallint not null check (semanas between 1 and 52),
  ativa          boolean not null default false,
  -- Cópia da anamnese usada para gerar (a ficha não muda se a anamnese mudar depois).
  anamnese       jsonb not null default '{}',
  plano          jsonb not null,
  extras         jsonb not null default '{}',
  atualizado_em  timestamptz not null default now()
);
create index fichas_aluno_idx on public.fichas (aluno_id);
create unique index fichas_uma_ativa_por_aluno on public.fichas (aluno_id) where ativa;

-- ---------------- Registros (o que o aluno fez num dia) ----------------
create table public.registros (
  -- O id pode vir do celular (registro criado sem internet).
  id             uuid primary key default gen_random_uuid(),
  ficha_id       uuid not null references public.fichas (id) on delete cascade,
  aluno_id       uuid not null references public.alunos (id) on delete cascade,
  data           date not null,
  tipo           text not null check (tipo in ('forca', 'corrida', 'mob')),
  letra          text check (char_length(letra) <= 3),
  -- [{ id, series: [{ kg, reps, rir }], feito }]
  itens          jsonb not null default '[]',
  pse            numeric(3, 1) check (pse between 0 and 10),
  nota           text check (char_length(nota) <= 2000),
  km             numeric(6, 2) check (km >= 0 and km < 1000),
  -- segundos
  tempo          integer check (tempo >= 0 and tempo < 360000),
  -- [{ regiao, intensidade (0 a 10), exercicio_id?, obs? }]
  dor            jsonb,
  origem         text not null default 'aluno' check (origem in ('aluno', 'instrutor', 'strava')),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  constraint registros_um_por_dia unique nulls not distinct (ficha_id, data, tipo, letra)
);
create index registros_aluno_data_idx on public.registros (aluno_id, data);

-- ---------------- Comentários do instrutor ----------------
create table public.comentarios (
  id           uuid primary key default gen_random_uuid(),
  registro_id  uuid not null references public.registros (id) on delete cascade,
  autor_id     uuid not null references auth.users (id) on delete cascade,
  texto        text not null check (char_length(texto) between 1 and 1000),
  criado_em    timestamptz not null default now(),
  lido_em      timestamptz
);
create index comentarios_registro_idx on public.comentarios (registro_id);

-- ---------------- Alertas ----------------
create table public.alertas (
  id            uuid primary key default gen_random_uuid(),
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  tipo          text not null check (tipo in ('dor', 'pse_alto', 'faltas')),
  registro_id   uuid references public.registros (id) on delete cascade,
  detalhe       text,
  -- Dor de 7/10 ou mais.
  destaque      boolean not null default false,
  criado_em     timestamptz not null default now(),
  resolvido_em  timestamptz
);
create index alertas_abertos_idx on public.alertas (instrutor_id) where resolvido_em is null;

-- ---------------- Pagamentos ----------------
create table public.pagamentos (
  id          uuid primary key default gen_random_uuid(),
  aluno_id    uuid not null references public.alunos (id) on delete cascade,
  referencia  text not null check (referencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor       numeric(10, 2) not null check (valor >= 0),
  pago_em     date not null,
  metodo      text not null default 'pix' check (metodo in ('pix', 'dinheiro', 'cartao', 'outro')),
  criado_em   timestamptz not null default now()
);
create index pagamentos_aluno_idx on public.pagamentos (aluno_id, referencia);

-- ---------------- Modelos de ficha ----------------
create table public.modelos (
  id            uuid primary key default gen_random_uuid(),
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 120),
  plano         jsonb not null,
  criado_em     timestamptz not null default now()
);
create index modelos_instrutor_idx on public.modelos (instrutor_id);

-- ---------------- Vídeos próprios do instrutor ----------------
create table public.videos_exercicios (
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  exercicio_id  text not null,
  url           text not null check (url ~ '^https://'),
  primary key (instrutor_id, exercicio_id)
);
