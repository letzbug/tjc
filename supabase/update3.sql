-- TORMAT · Update 3: eigenes Feld für das Baujahr der Jukeboxen
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und auf "Run" drücken.
-- Ändert keine bestehenden Daten, fügt nur eine leere Spalte hinzu. Kann mehrfach laufen.

alter table public.machines add column if not exists year int;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'machines_year_range') then
    alter table public.machines add constraint machines_year_range check (year is null or year between 1900 and 2100);
  end if;
end $$;

-- Supabase die neue Spalte sofort bekannt machen
notify pgrst, 'reload schema';
