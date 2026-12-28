-- TheNyala's admin page (admin.html): who may sign in, and what the nyala-admin Edge Function may ask for.
-- These accounts are TheNyala's own. They are not Supabase Auth users, so they open nothing but this page. The page never
-- reaches the database: it asks the function, and every function below that returns client details checks the session first.
-- Everything here is shut to anon and authenticated.

create table public.nyala_admins (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) <= 320 and email = lower(btrim(email))),
  name text not null check (char_length(name) between 1 and 100),
  password_hash text,                          -- pbkdf2-sha256$rounds$salt$hash; empty until the setup link is used
  totp_secret text,                            -- the authenticator app's key
  totp_last_step bigint not null default 0,    -- the last code used: each code works once
  setup_hash text,                             -- SHA-256 of the one-time setup link's code
  setup_until timestamptz,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index nyala_admins_email_idx on public.nyala_admins (email);
comment on table public.nyala_admins is
  'TheNyala admin page: who may sign in. Add someone, or reset a lost phone or password, with: select public.nyala_admin_invite(''their@email'', ''Their name''); Remove someone by deleting their row: they are signed out at once.';

create table public.nyala_admin_sessions (
  token_hash text primary key check (char_length(token_hash) = 64), -- the session's code itself is only in their browser
  admin_id bigint not null references public.nyala_admins (id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index nyala_admin_sessions_admin_id_idx on public.nyala_admin_sessions (admin_id);

create table public.nyala_admin_tries ( -- sign-in tries, counted per connection and per account
  key text primary key check (char_length(key) <= 80),
  tries integer not null,
  until timestamptz not null
);

alter table public.nyala_admins enable row level security;
alter table public.nyala_admin_sessions enable row level security;
alter table public.nyala_admin_tries enable row level security;
revoke all on table public.nyala_admins, public.nyala_admin_sessions, public.nyala_admin_tries from anon, authenticated;

-- Run by the owner in the SQL editor: adds a person, or starts one over (lost phone, forgotten password), and returns the
-- link to send them. It works once, for three days. Their old password, phone and sessions stop working straight away.
create function public.nyala_admin_invite(p_email text, p_name text,
  p_page text default 'https://karloantonopenaranda-creator.github.io/TheNyala-website/admin.html') returns text
language plpgsql security invoker set search_path = '' as $$
declare
  code text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  who bigint;
begin
  if btrim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'That is not an email address: %', p_email; end if;
  insert into public.nyala_admins as a (email, name, setup_hash, setup_until)
  values (lower(btrim(p_email)), btrim(p_name), encode(sha256(convert_to(code, 'UTF8')), 'hex'), now() + interval '3 days')
  on conflict (email) do update set name = excluded.name, setup_hash = excluded.setup_hash, setup_until = excluded.setup_until,
    password_hash = null, totp_secret = null, totp_last_step = 0
  returning a.id into who;
  delete from public.nyala_admin_sessions where admin_id = who;
  return p_page || '#setup=' || code;
end $$;

-- Counts a try against each key ({"key": [most, minutes]}) and says whether all are still within their limit. Counting and
-- checking are one step, so tries sent at the same moment are still counted one by one.
create function public.nyala_admin_try(p_tries jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare k text; rule jsonb; n integer; fine boolean := true;
begin
  delete from public.nyala_admin_tries where key in (select key from public.nyala_admin_tries where until < now() order by key limit 500 for update skip locked);
  for k, rule in select key, value from jsonb_each(p_tries) order by key loop
    insert into public.nyala_admin_tries as t (key, tries, until) values (k, 1, now() + make_interval(mins => (rule->>1)::integer))
    on conflict (key) do update set tries = case when t.until < now() then 1 else t.tries + 1 end,
      until = case when t.until < now() then excluded.until else t.until end
    returning t.tries into n;
    if n > (rule->>0)::integer then fine := false; end if;
  end loop;
  return fine;
end $$;

create function public.nyala_admin_find(p_email text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select to_jsonb(a) - 'setup_hash' - 'setup_until' from public.nyala_admins a where a.email = lower(btrim(p_email)) and a.password_hash is not null;
$$;

-- Starts a session once the password and code are right. False when that code was already used.
create function public.nyala_admin_open(p_admin bigint, p_step bigint, p_token text) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.nyala_admins set totp_last_step = p_step, last_login_at = now()
  where id = p_admin and password_hash is not null and totp_last_step < p_step;
  if not found then return false; end if;
  delete from public.nyala_admin_sessions where expires_at < now();
  insert into public.nyala_admin_sessions (token_hash, admin_id) values (p_token, p_admin);
  return true;
end $$;

create function public.nyala_admin_setup(p_setup text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('email', email, 'name', name) from public.nyala_admins where setup_hash = p_setup and setup_until > now();
$$;

create function public.nyala_admin_setup_finish(p_setup text, p_password text, p_totp text, p_step bigint, p_token text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare who bigint;
begin
  update public.nyala_admins set password_hash = p_password, totp_secret = p_totp, totp_last_step = p_step,
    setup_hash = null, setup_until = null, last_login_at = now()
  where setup_hash = p_setup and setup_until > now() returning id into who;
  if who is null then return false; end if;
  insert into public.nyala_admin_sessions (token_hash, admin_id) values (p_token, who);
  return true;
end $$;

-- Whose session this is, or null: over after 12 hours, or an hour without use. p_quiet: the page's own once-a-minute look
-- for new bookings, which doesn't count as use.
create function public.nyala_admin_me(p_token text, p_quiet boolean default false) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare who bigint;
begin
  select admin_id into who from public.nyala_admin_sessions
  where token_hash = p_token and expires_at > now() and seen_at > now() - interval '1 hour';
  if who is null then return null; end if;
  if not p_quiet then update public.nyala_admin_sessions set seen_at = now() where token_hash = p_token; end if;
  return (select jsonb_build_object('name', name, 'email', email) from public.nyala_admins where id = who);
end $$;

create function public.nyala_admin_close(p_token text) returns void
language sql security invoker set search_path = '' as $$ delete from public.nyala_admin_sessions where token_hash = p_token; $$;

-- The three below answer null when nobody is signed in.
create function public.nyala_admin_list(p_token text, p_status text, p_before timestamptz default null, p_quiet boolean default false) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me jsonb := public.nyala_admin_me(p_token, p_quiet); items jsonb;
begin
  if me is null then return null; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') into items from (
    select kind, id, created_at, name, reading from public.nyala_leads
    where status = p_status and (p_before is null or created_at < p_before) order by created_at desc limit 51) x;
  return jsonb_build_object('me', me, 'items', case when jsonb_array_length(items) > 50 then items - 50 else items end, 'more', jsonb_array_length(items) > 50,
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.nyala_leads group by status) c));
end $$;

create function public.nyala_admin_item(p_token text, p_kind text, p_id bigint) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if public.nyala_admin_me(p_token) is null then return null; end if;
  if p_kind = 'booking' then
    return jsonb_build_object('item', (select jsonb_build_object('kind', 'booking', 'id', id, 'created_at', created_at, 'status', status,
      'name', name, 'email', email, 'reading', reading, 'answers', answers) from public.nyala_intakes where id = p_id));
  end if;
  return jsonb_build_object('item', (select jsonb_build_object('kind', 'message', 'id', id, 'created_at', created_at, 'status', status,
    'name', name, 'email', email, 'message', message) from public.nyala_messages where id = p_id));
end $$;

create function public.nyala_admin_mark(p_token text, p_kind text, p_id bigint, p_status text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if public.nyala_admin_me(p_token) is null then return null; end if;
  if p_status not in ('new', 'replied', 'done', 'spam') then return jsonb_build_object('ok', false); end if;
  if p_kind = 'booking' then update public.nyala_intakes set status = p_status where id = p_id;
  else update public.nyala_messages set status = p_status where id = p_id; end if;
  return jsonb_build_object('ok', found);
end $$;

-- the invite is for the owner in the SQL editor only; the rest is for the Edge Function only
revoke all on function public.nyala_admin_invite(text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.nyala_admin_try(jsonb), public.nyala_admin_find(text), public.nyala_admin_open(bigint, bigint, text),
  public.nyala_admin_setup(text), public.nyala_admin_setup_finish(text, text, text, bigint, text), public.nyala_admin_me(text, boolean),
  public.nyala_admin_close(text), public.nyala_admin_list(text, text, timestamptz, boolean), public.nyala_admin_item(text, text, bigint),
  public.nyala_admin_mark(text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.nyala_admin_try(jsonb), public.nyala_admin_find(text), public.nyala_admin_open(bigint, bigint, text),
  public.nyala_admin_setup(text), public.nyala_admin_setup_finish(text, text, text, bigint, text), public.nyala_admin_me(text, boolean),
  public.nyala_admin_close(text), public.nyala_admin_list(text, text, timestamptz, boolean), public.nyala_admin_item(text, text, bigint),
  public.nyala_admin_mark(text, text, bigint, text) to service_role;
