-- Ločena SQL migracija: stroge številčne omejitve za delavce, delovne ure in količine materialov
-- Zaženite v Supabase Dashboard -> SQL Editor.

alter table public.daily_entries
  drop constraint if exists chk_daily_entries_workers_range;
alter table public.daily_entries
  add constraint chk_daily_entries_workers_range
  check (workers >= 0 and workers <= 9999);

alter table public.daily_entries
  drop constraint if exists chk_daily_entries_hours_range;
alter table public.daily_entries
  add constraint chk_daily_entries_hours_range
  check (hours >= 0 and hours <= 99999.99);

alter table public.materials
  drop constraint if exists chk_materials_quantity_range;
alter table public.materials
  add constraint chk_materials_quantity_range
  check (quantity >= 0.01 and quantity <= 999999.99);
