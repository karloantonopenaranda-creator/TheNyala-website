-- Applied 2026-12-28 to TheNyala's Supabase project. Kept here as the record of TheNyala's tables.
-- TheNyala website forms. Rows are written only by the nyala-submit Edge Function with the service role.
-- RLS is on with no policies and anon/authenticated hold no privileges, so the public key of this project cannot reach
-- them; the reader works through the dashboard's Table Editor.

create table public.nyala_intakes (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  reading text not null check (char_length(reading) between 1 and 80),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 32768),
  source jsonb not null default '{}'::jsonb check (jsonb_typeof(source) = 'object' and pg_column_size(source) <= 4096),
  client_hash text check (char_length(client_hash) <= 64),
  status text not null default 'new' check (status in ('new', 'replied', 'done', 'spam')),
  notified_at timestamptz
);
comment on table public.nyala_intakes is
  'TheNyala website: reading intakes from book.html, one row per intake. answers holds every field the visitor filled in; source says which ad or link brought them. Set status as you work through them. Written only by the nyala-submit Edge Function.';
comment on column public.nyala_intakes.client_hash is
  'A one-way hash of the sender''s internet address, used only to slow down repeated sending (spam). Not reversible.';

create table public.nyala_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  message text not null check (char_length(message) between 1 and 5000),
  source jsonb not null default '{}'::jsonb check (jsonb_typeof(source) = 'object' and pg_column_size(source) <= 4096),
  client_hash text check (char_length(client_hash) <= 64),
  status text not null default 'new' check (status in ('new', 'replied', 'done', 'spam')),
  notified_at timestamptz
);
comment on table public.nyala_messages is
  'TheNyala website: messages from contact.html. Set status as you reply. Written only by the nyala-submit Edge Function.';

alter table public.nyala_intakes enable row level security;
alter table public.nyala_messages enable row level security;
revoke all on table public.nyala_intakes, public.nyala_messages from anon, authenticated;

create index nyala_intakes_created_at_idx on public.nyala_intakes (created_at desc);
create index nyala_messages_created_at_idx on public.nyala_messages (created_at desc);
create index nyala_intakes_client_hash_idx on public.nyala_intakes (client_hash, created_at);
create index nyala_messages_client_hash_idx on public.nyala_messages (client_hash, created_at);
