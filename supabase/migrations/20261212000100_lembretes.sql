-- Ápice: lembrete de treino no celular do aluno e aviso de dor para o instrutor (Fase 3).
-- Precisa da migração 20261211000300_avisos.sql antes. Pode rodar mais de uma vez sem problema.

-- Aparelho do instrutor: chaves para mandar texto no aviso e escolha do aviso de dor.
alter table public.avisos_aparelhos add column if not exists p256dh text check (char_length(p256dh) <= 200);
alter table public.avisos_aparelhos add column if not exists auth text check (char_length(auth) <= 100);
alter table public.avisos_aparelhos add column if not exists dor boolean not null default true;
grant update (p256dh, auth, dor) on public.avisos_aparelhos to authenticated;

-- Cada alerta de dor avisa uma vez só.
alter table public.alertas add column if not exists aviso_em timestamptz;

-- Aparelhos dos alunos com lembrete de treino ligado.
create table if not exists public.lembretes_aparelhos (
  endereco      text primary key check (endereco ~ '^https://' and char_length(endereco) <= 1000),
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  p256dh        text not null check (char_length(p256dh) <= 200),
  auth          text not null check (char_length(auth) <= 100),
  hora          time not null default '07:00',
  -- Dia (Brasília) em que o lembrete já foi conferido: no máximo um por dia.
  ultimo_envio  date,
  criado_em     timestamptz not null default now()
);
create index if not exists lembretes_aparelhos_aluno_idx on public.lembretes_aparelhos (aluno_id);

alter table public.lembretes_aparelhos enable row level security;
revoke all on public.lembretes_aparelhos from anon, authenticated;
grant select, insert, delete on public.lembretes_aparelhos to authenticated;
grant update (hora) on public.lembretes_aparelhos to authenticated;
grant select, insert, update, delete on public.lembretes_aparelhos to service_role;

drop policy if exists "aluno cuida dos seus lembretes" on public.lembretes_aparelhos;
create policy "aluno cuida dos seus lembretes" on public.lembretes_aparelhos
  for all to authenticated
  using (privado.sou_o_aluno(aluno_id))
  with check (privado.sou_o_aluno(aluno_id));

notify pgrst, 'reload schema';
