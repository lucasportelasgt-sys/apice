-- Ápice: permissões da chave secreta (service_role).
--
-- A chave secreta é usada só no computador do administrador (npm run importar)
-- e, mais tarde, nas Edge Functions. Ela nunca vai para o app.
-- Nos projetos novos do Supabase, as tabelas não recebem permissão automática
-- para ela; por isso damos aqui, de forma explícita.

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Tabelas criadas no futuro (pelo postgres) já nascem com a mesma permissão.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
