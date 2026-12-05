-- ============================================================================
-- Etapa 1.13: logo do instrutor no Supabase Storage.
--
-- Cria o bucket "logos" (público: o logo aparece nos PDFs e não é dado pessoal)
-- e as regras: cada instrutor só envia, troca e apaga arquivos na própria pasta
-- ("<id do instrutor>/logo.png"). Aluno e visitante não enviam nada.
-- Pode ser rodado mais de uma vez sem problema.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 524288, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "logos: instrutor vê a própria pasta" on storage.objects;
create policy "logos: instrutor vê a própria pasta" on storage.objects
  for select to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "logos: instrutor envia na própria pasta" on storage.objects;
create policy "logos: instrutor envia na própria pasta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select privado.sou_instrutor())
  );

drop policy if exists "logos: instrutor troca o que está na própria pasta" on storage.objects;
create policy "logos: instrutor troca o que está na própria pasta" on storage.objects
  for update to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select privado.sou_instrutor())
  );

drop policy if exists "logos: instrutor apaga o que está na própria pasta" on storage.objects;
create policy "logos: instrutor apaga o que está na própria pasta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
