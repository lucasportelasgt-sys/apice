-- Índices nas chaves estrangeiras que ainda não tinham (aviso "Unindexed foreign keys"
-- do Performance Advisor). Deixam mais rápidas as buscas por aluno e por instrutor e
-- a exclusão de contas. Pode rodar mais de uma vez.

create index if not exists alertas_aluno_id_idx on public.alertas (aluno_id);
create index if not exists alertas_registro_id_idx on public.alertas (registro_id);
create index if not exists comentarios_autor_id_idx on public.comentarios (autor_id);
create index if not exists consentimentos_aceito_por_idx on public.consentimentos (aceito_por);
create index if not exists consentimentos_termo_versao_idx on public.consentimentos (termo_versao);
create index if not exists convites_instrutor_id_idx on public.convites (instrutor_id);
create index if not exists convites_usado_por_idx on public.convites (usado_por);
create index if not exists fichas_instrutor_id_idx on public.fichas (instrutor_id);

notify pgrst, 'reload schema';
