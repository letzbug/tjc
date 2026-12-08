-- TORMAT · The Jukebox Cave
-- Datenbank für Stufe 1, mit Platz für Stufe 2 (Fotos, Wiki, Quellen, Brille).
-- Im Supabase-Dashboard unter "SQL Editor" komplett einfügen und auf "Run" drücken.
-- Das Skript kann gefahrlos mehrmals ausgeführt werden.

-- ---------- Kunden ----------
create table if not exists public.customers (
  id              uuid primary key default gen_random_uuid(),
  owner           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code            text not null,                 -- Wahl-Code wie W3
  first_name      text,
  last_name       text not null,
  company         text,
  street          text,
  zip             text,
  town            text,
  phone           text,
  email           text,
  consent_date    date not null default current_date,  -- Einwilligung (RGPD)
  consent_source  text,                           -- Werkstatt, Messe: ..., Import ...
  notes           text,
  lead            jsonb,                          -- Messe-Kontakt: event, date, t, interest[], brands[], note, due, done
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (owner, code)
);

-- ---------- Käufe ----------
create table if not exists public.purchases (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id  uuid not null references public.customers(id) on delete cascade,
  date         date not null default current_date,
  item         text not null,
  price        numeric(10,2),
  created_at   timestamptz not null default now()
);

-- ---------- Jukeboxen ----------
create table if not exists public.machines (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id  uuid not null references public.customers(id) on delete cascade,
  brand        text not null check (brand in ('S','W','A','R','N','X')),  -- Seeburg, Wurlitzer, AMI, Rock-Ola, NSM, Andere
  model        text not null,
  serial       text,
  mods         text[] not null default '{}',     -- Umbauten, z. B. Freispiel
  notes        text,
  created_at   timestamptz not null default now()
);

-- ---------- Einsätze / Fälle ----------
create table if not exists public.jobs (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  machine_id  uuid not null references public.machines(id) on delete cascade,
  date        date not null default current_date,
  symptom     text not null,
  cause       text,
  fix         text,
  status      text not null default 'Diagnose' check (status in ('Diagnose','Teile bestellt','Termin','Angebot','Erledigt')),
  due         date,
  closed_at   date,
  created_at  timestamptz not null default now()
);

-- ---------- Dokumente (Dateien liegen im Storage-Bucket "files") ----------
create table if not exists public.docs (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand       text not null,
  model       text not null default '*',          -- '*' = alle Modelle der Marke
  title       text not null,
  type        text not null,
  pages       int,
  size_bytes  bigint,
  path        text,
  note        text,
  created_at  timestamptz not null default now()
);

-- ---------- Wiki ----------
create table if not exists public.wiki (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand       text not null,
  model       text not null,
  topic       text,
  title       text not null,
  body        text not null,
  source      text,
  verified    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- Quellen für die Recherche (Stufe 2) ----------
create table if not exists public.sources (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url         text not null,
  host        text,
  created_at  timestamptz not null default now()
);

-- ---------- Fotos zu Jukeboxen und Fällen (Handy jetzt, Brille später) ----------
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  machine_id  uuid not null references public.machines(id) on delete cascade,
  job_id      uuid references public.jobs(id) on delete set null,
  path        text not null,
  source      text not null default 'phone' check (source in ('phone','glasses')),
  note        text,
  created_at  timestamptz not null default now()
);

create index if not exists purchases_customer_idx on public.purchases(customer_id);
create index if not exists machines_customer_idx  on public.machines(customer_id);
create index if not exists jobs_machine_idx       on public.jobs(machine_id);
create index if not exists photos_machine_idx     on public.photos(machine_id);
create index if not exists wiki_model_idx         on public.wiki(brand, model);
create index if not exists docs_model_idx         on public.docs(brand, model);

-- ---------- Zugriff: jeder sieht nur seine eigenen Zeilen ----------
do $$
declare t text;
begin
  foreach t in array array['customers','purchases','machines','jobs','docs','wiki','sources','photos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid())', t);
  end loop;
end $$;

-- ---------- Datei-Ablage: privater Bucket, jeder nur in seinem eigenen Ordner ----------
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do nothing;

drop policy if exists "tormat files read"   on storage.objects;
drop policy if exists "tormat files insert" on storage.objects;
drop policy if exists "tormat files update" on storage.objects;
drop policy if exists "tormat files delete" on storage.objects;

create policy "tormat files read" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tormat files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tormat files update" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tormat files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
