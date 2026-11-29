-- Ločena SQL migracija: dodajanje neobveznega polja supervisor_name na tabelo projects
-- Zaženite v Supabase Dashboard -> SQL Editor.

alter table public.projects
  add column if not exists supervisor_name text not null default '';
