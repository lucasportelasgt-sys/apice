-- Ápice: relógio que chama a função "avisos" a cada 5 minutos (lembretes de treino e aviso de dor).
-- Rode no SQL Editor do Supabase DEPOIS das migrações 20261211000300_avisos.sql e
-- 20261212000100_lembretes.sql. Pode rodar de novo sem problema (o agendamento é trocado, não duplicado).
-- Não fica nas migrações porque o banco de teste local não tem pg_cron.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
grant usage on schema cron to postgres;

select cron.schedule(
  'apice-avisos',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://rljoqcjvyfiknseljfar.supabase.co/functions/v1/avisos',
    body := '{"acao":"rodar"}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
  $$
);

-- Para conferir depois: as últimas chamadas e se deram certo.
-- select status_code, content, created from net._http_response order by created desc limit 5;
