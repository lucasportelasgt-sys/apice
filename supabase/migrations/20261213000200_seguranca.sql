-- Ápice: revisão de segurança da Fase 4. Pode rodar mais de uma vez sem problema.

-- A conta do aluno só se liga ao cadastro pelo convite ou pelo link público (funções do banco).
-- Antes, o instrutor podia gravar direto o "user_id" de qualquer conta num aluno dele.
create or replace function privado.alunos_conta_so_pelo_convite()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Dentro de aceitar_convite / entrar_pelo_link o usuário é o dono das funções, não o app.
  if current_user in ('authenticated', 'anon')
     and new.user_id is not null
     and (tg_op = 'INSERT' or new.user_id is distinct from old.user_id) then
    raise exception 'A conta do aluno só é ligada pelo convite.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists alunos_conta_so_pelo_convite on public.alunos;
create trigger alunos_conta_so_pelo_convite before insert or update of user_id on public.alunos
  for each row execute function privado.alunos_conta_so_pelo_convite();
revoke execute on function privado.alunos_conta_so_pelo_convite() from public, anon, authenticated;

notify pgrst, 'reload schema';
