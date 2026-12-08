-- TORMAT · Stufe 2: Gesprächsverlauf der Fälle mit Claude
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und auf "Run" drücken. Kann mehrfach laufen.

create table if not exists public.case_messages (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id      uuid not null references public.jobs(id) on delete cascade,
  role        text not null check (role in ('user','assistant')),
  body        text not null,
  photo_ids   uuid[] not null default '{}',
  meta        jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists case_messages_job_idx on public.case_messages(job_id, created_at);

alter table public.case_messages enable row level security;
revoke all on public.case_messages from anon;
grant select, insert, update, delete on public.case_messages to authenticated;
drop policy if exists own_rows on public.case_messages;
create policy own_rows on public.case_messages for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
