-- Gradko — Supabase PostgreSQL migracija, RLS politike, API dovoljenja in Storage nastavitve
-- Zaženite ta skript v Supabase Dashboard -> SQL Editor.

-- 1. Razširitev za UUID
create extension if not exists "pgcrypto";

-- 2. Profili uporabnikov (1:1 z auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'Vodja gradbišča',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Uporabnik vidi samo svoj profil" on public.profiles;
create policy "Uporabnik vidi samo svoj profil"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Uporabnik lahko posodobi samo svoj profil" on public.profiles;
create policy "Uporabnik lahko posodobi samo svoj profil"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Vloga je vedno privzeto 'Vodja gradbišča'; iz raw_user_meta_data se bere izključno prikazno ime.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    'Vodja gradbišča'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. Pomožna funkcija za posodabljanje updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 4. Projekti
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  location text not null,
  client text not null,
  supervisor_name text not null default '',
  start_date date not null,
  expected_end_date date not null,
  description text not null default '',
  status text not null check (status in ('Načrtovano', 'V izvajanju', 'Zaključeno')),
  historical_hours integer not null default 0 check (historical_hours >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_projects_dates check (expected_end_date >= start_date)
);

alter table public.projects
  drop constraint if exists chk_projects_dates;
alter table public.projects
  add constraint chk_projects_dates check (expected_end_date >= start_date);

create index if not exists idx_projects_user_id on public.projects(user_id);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute procedure public.set_updated_at();

alter table public.projects enable row level security;

drop policy if exists "Uporabnik vidi samo svoje projekte" on public.projects;
create policy "Uporabnik vidi samo svoje projekte"
  on public.projects for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Uporabnik ustvarja samo svoje projekte" on public.projects;
create policy "Uporabnik ustvarja samo svoje projekte"
  on public.projects for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Uporabnik posodablja samo svoje projekte" on public.projects;
create policy "Uporabnik posodablja samo svoje projekte"
  on public.projects for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Uporabnik briše samo svoje projekte" on public.projects;
create policy "Uporabnik briše samo svoje projekte"
  on public.projects for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Dnevni vnosi gradbenega dnevnika in varno atomarno generiranje številk poročil
create table if not exists public.report_counters (
  user_id uuid not null references auth.users(id) on delete cascade,
  report_year integer not null,
  last_seq integer not null default 0,
  primary key (user_id, report_year)
);

alter table public.report_counters enable row level security;

create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  report_number text not null default '',
  date date not null,
  weather text not null default '',
  workers integer not null default 0 check (workers >= 0 and workers <= 9999),
  hours numeric(8,2) not null default 0 check (hours >= 0 and hours <= 99999.99),
  description text not null default '',
  notes text not null default '',
  site_manager_name text not null default '',
  supervisor_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_daily_entries_user_report_number unique (user_id, report_number)
);

alter table public.daily_entries
  drop constraint if exists uq_daily_entries_user_report_number;
alter table public.daily_entries
  add constraint uq_daily_entries_user_report_number unique (user_id, report_number);

create index if not exists idx_daily_entries_user_id on public.daily_entries(user_id);
create index if not exists idx_daily_entries_project_id on public.daily_entries(project_id);

create or replace function public.assign_daily_entry_report_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year integer;
  v_seq integer;
  v_seq_text text;
begin
  v_year := extract(year from coalesce(new.date, current_date))::integer;

  insert into public.report_counters (user_id, report_year, last_seq)
  values (new.user_id, v_year, 1)
  on conflict (user_id, report_year)
  do update set last_seq = public.report_counters.last_seq + 1
  returning last_seq into v_seq;

  v_seq_text := case
    when v_seq < 1000 then lpad(v_seq::text, 3, '0')
    else v_seq::text
  end;

  -- Vedno prepišemo report_number na strežniku, da ga odjemalec ne more podtakniti
  new.report_number := 'GD-' || v_year::text || '-' || v_seq_text;
  return new;
end;
$$;

drop trigger if exists trg_daily_entries_report_number on public.daily_entries;
create trigger trg_daily_entries_report_number
  before insert on public.daily_entries
  for each row execute procedure public.assign_daily_entry_report_number();

create or replace function public.prevent_report_number_update()
returns trigger
language plpgsql
as $$
begin
  if new.report_number is distinct from old.report_number then
    raise exception 'Številke poročila ni dovoljeno ročno spreminjati.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_daily_entries_prevent_report_number_update on public.daily_entries;
create trigger trg_daily_entries_prevent_report_number_update
  before update on public.daily_entries
  for each row execute procedure public.prevent_report_number_update();

drop trigger if exists trg_daily_entries_updated_at on public.daily_entries;
create trigger trg_daily_entries_updated_at
  before update on public.daily_entries
  for each row execute procedure public.set_updated_at();

alter table public.daily_entries enable row level security;

drop policy if exists "Uporabnik vidi samo svoje dnevne vnose" on public.daily_entries;
create policy "Uporabnik vidi samo svoje dnevne vnose"
  on public.daily_entries for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik ustvarja samo svoje dnevne vnose" on public.daily_entries;
create policy "Uporabnik ustvarja samo svoje dnevne vnose"
  on public.daily_entries for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik posodablja samo svoje dnevne vnose" on public.daily_entries;
create policy "Uporabnik posodablja samo svoje dnevne vnose"
  on public.daily_entries for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik briše samo svoje dnevne vnose" on public.daily_entries;
create policy "Uporabnik briše samo svoje dnevne vnose"
  on public.daily_entries for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. Materiali pri dnevnih vnosih
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.daily_entries(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  quantity numeric(10,2) not null default 0 check (quantity >= 0.01 and quantity <= 999999.99),
  unit text not null check (unit in ('m³', 't', 'kg', 'm²', 'm', 'kos'))
);

create index if not exists idx_materials_entry_id on public.materials(entry_id);
create index if not exists idx_materials_user_id on public.materials(user_id);

alter table public.materials enable row level security;

drop policy if exists "Uporabnik vidi samo svoje materiale" on public.materials;
create policy "Uporabnik vidi samo svoje materiale"
  on public.materials for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik dodaja samo svoje materiale" on public.materials;
create policy "Uporabnik dodaja samo svoje materiale"
  on public.materials for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik posodablja samo svoje materiale" on public.materials;
create policy "Uporabnik posodablja samo svoje materiale"
  on public.materials for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik briše samo svoje materiale" on public.materials;
create policy "Uporabnik briše samo svoje materiale"
  on public.materials for delete
  to authenticated
  using (auth.uid() = user_id);

-- 7. Fotografije gradbišča (metapodatki v bazi, datoteke v Storage)
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.daily_entries(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null,
  filename text not null,
  caption text not null default '',
  date_label text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_photos_entry_id on public.photos(entry_id);
create index if not exists idx_photos_user_id on public.photos(user_id);

alter table public.photos enable row level security;

drop policy if exists "Uporabnik vidi samo svoje fotografije" on public.photos;
create policy "Uporabnik vidi samo svoje fotografije"
  on public.photos for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik dodaja samo svoje fotografije" on public.photos;
create policy "Uporabnik dodaja samo svoje fotografije"
  on public.photos for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and storage_path like (auth.uid()::text || '/%')
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik posodablja samo svoje fotografije" on public.photos;
create policy "Uporabnik posodablja samo svoje fotografije"
  on public.photos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and storage_path like (auth.uid()::text || '/%')
    and exists (
      select 1 from public.daily_entries e
      where e.id = entry_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Uporabnik briše samo svoje fotografije" on public.photos;
create policy "Uporabnik briše samo svoje fotografije"
  on public.photos for delete
  to authenticated
  using (auth.uid() = user_id);

-- 8. Izrecna API dovoljenja za avtenticirane uporabnike (uporabnik ne more spreminjati stolpca role)
grant usage on schema public to authenticated;
revoke update on public.profiles from authenticated;
grant select, update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.daily_entries to authenticated;
grant select, insert, update, delete on public.materials to authenticated;
grant select, insert, update, delete on public.photos to authenticated;

-- 9. Zasebni Supabase Storage bucket za fotografije gradbišča (JPEG, PNG, WebP; največ 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-photos',
  'site-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Uporabnik bere samo svoje fotografije v Storage" on storage.objects;
create policy "Uporabnik bere samo svoje fotografije v Storage"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'site-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Uporabnik nalaga samo v svojo mapo v Storage" on storage.objects;
create policy "Uporabnik nalaga samo v svojo mapo v Storage"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'site-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Uporabnik posodablja samo svoje fotografije v Storage" on storage.objects;
create policy "Uporabnik posodablja samo svoje fotografije v Storage"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'site-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'site-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Uporabnik briše samo svoje fotografije v Storage" on storage.objects;
create policy "Uporabnik briše samo svoje fotografije v Storage"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'site-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
