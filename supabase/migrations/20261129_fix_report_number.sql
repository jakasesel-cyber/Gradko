-- Ločena SQL migracija: varno generiranje številk poročil tudi nad 999
-- in preprečitev ročnega spreminjanja report_number pri INSERT in UPDATE.
-- Zaženite v Supabase Dashboard -> SQL Editor.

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
