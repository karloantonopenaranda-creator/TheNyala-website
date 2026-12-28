-- TheNyala's forms: flood protection and ad attribution. Used only by the nyala-submit Edge Function (service role).
-- Everything here is shut to anon and authenticated.

-- held: kept for the reader to check, not announced by email (sent during a flood, or by one connection sending many)
alter table public.nyala_intakes drop constraint nyala_intakes_status_check;
alter table public.nyala_intakes add constraint nyala_intakes_status_check check (status in ('new', 'replied', 'done', 'spam', 'held'));
alter table public.nyala_messages drop constraint nyala_messages_status_check;
alter table public.nyala_messages add constraint nyala_messages_status_check check (status in ('new', 'replied', 'done', 'spam', 'held'));

alter table public.nyala_intakes add column channel text check (char_length(channel) <= 40);
alter table public.nyala_messages add column channel text check (char_length(channel) <= 40);
comment on column public.nyala_intakes.channel is 'How they found the site, worked out from source: Paid ad, Social, Search, AI answer, Email, Campaign link, Other website or Direct.';

-- room for two touches with long click ids, and for long answers in any alphabet: a size limit must never cost a booking
alter table public.nyala_intakes drop constraint nyala_intakes_source_check, drop constraint nyala_intakes_answers_check;
alter table public.nyala_intakes add constraint nyala_intakes_source_check check (jsonb_typeof(source) = 'object' and pg_column_size(source) <= 65536),
  add constraint nyala_intakes_answers_check check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 262144);
alter table public.nyala_messages drop constraint nyala_messages_source_check;
alter table public.nyala_messages add constraint nyala_messages_source_check check (jsonb_typeof(source) = 'object' and pg_column_size(source) <= 65536);

-- one row: the limits (edit them here, no redeploy) and whether a flood is under way
create table public.nyala_guard (
  id boolean primary key default true check (id),
  require_pass boolean not null default false,
  per_connection integer not null default 6,       -- forms an hour from one connection before the rest are held
  per_connection_max integer not null default 20,  -- and before they are refused
  flood_after integer not null default 20,         -- forms in ten minutes, from everyone, that start flood mode
  site_max integer not null default 300,           -- forms an hour, from everyone, before all are refused
  flood_until timestamptz,
  flood_started_at timestamptz,
  alerted_at timestamptz
);
insert into public.nyala_guard default values;

-- each form's pass works once
create table public.nyala_form_passes (
  pass_id text primary key check (char_length(pass_id) <= 64),
  used_at timestamptz not null default now()
);
create index nyala_form_passes_used_at_idx on public.nyala_form_passes (used_at);

-- what was turned away: one row per hour and reason, so a flood of any size stays a handful of rows
create table public.nyala_blocked (
  hour timestamptz not null,
  reason text not null check (char_length(reason) <= 40),
  attempts bigint not null default 0,
  last_at timestamptz not null default now(),
  primary key (hour, reason)
);
comment on table public.nyala_blocked is 'TheNyala website: forms turned away, counted by hour and reason.';

alter table public.nyala_guard enable row level security;
alter table public.nyala_form_passes enable row level security;
alter table public.nyala_blocked enable row level security;
revoke all on table public.nyala_guard, public.nyala_form_passes, public.nyala_blocked from anon, authenticated;

-- Adds up refused attempts. True when the reader should be told: 200 or more this hour, at most one alert in 6 hours.
create function public.nyala_note_blocked(p_counts jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare total bigint;
begin
  insert into public.nyala_blocked as b (hour, reason, attempts)
  select date_trunc('hour', now()), left(key, 40), value::bigint from jsonb_each_text(p_counts) order by key
  on conflict (hour, reason) do update set attempts = b.attempts + excluded.attempts, last_at = now();
  select sum(attempts) into total from public.nyala_blocked where hour = date_trunc('hour', now());
  if total < 200 then return false; end if;
  update public.nyala_guard set alerted_at = now() where id and (alerted_at is null or alerted_at < now() - interval '6 hours');
  return found;
end $$;

-- Counts and saves a form in one step. Only one call runs at a time, so forms sent together are counted one by one;
-- a call that finds another at work returns 'busy' at once (the function tries again) instead of queueing up
-- database connections.
create function public.nyala_save_form(p_form text, p_row jsonb, p_client text, p_pass text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  g public.nyala_guard;
  mine integer; ten integer; hourly integer;
  verdict text := 'new'; why text; saved bigint; flood boolean; alert boolean := false;
begin
  if not pg_catalog.pg_try_advisory_xact_lock(726100128) then return jsonb_build_object('result', 'busy'); end if;
  -- the same form sent twice (a lost reply, a second press): it is already here
  if p_pass is not null and exists (select 1 from public.nyala_form_passes where pass_id = p_pass) then
    return jsonb_build_object('result', 'duplicate');
  end if;

  select * into g from public.nyala_guard where id;
  select count(*) filter (where r.client_hash = p_client), count(*) filter (where r.created_at > now() - interval '10 minutes'), count(*)
    into mine, ten, hourly
  from (select client_hash, created_at from public.nyala_intakes where created_at > now() - interval '1 hour'
        union all select client_hash, created_at from public.nyala_messages where created_at > now() - interval '1 hour') r;

  if mine >= g.per_connection_max then why := 'connection_limit'; elsif hourly >= g.site_max then why := 'site_limit'; end if;
  if why is not null then
    return jsonb_build_object('result', 'refused', 'reason', why, 'alert', public.nyala_note_blocked(jsonb_build_object(why, 1)));
  end if;

  flood := coalesce(g.flood_until > now(), false);
  if ten >= g.flood_after then
    update public.nyala_guard set flood_until = now() + interval '30 minutes',
      flood_started_at = case when flood then flood_started_at else now() end where id;
    if not flood then
      update public.nyala_guard set alerted_at = now() where id and (alerted_at is null or alerted_at < now() - interval '6 hours');
      alert := found;
    end if;
    flood := true;
  end if;
  if flood or mine >= g.per_connection then verdict := 'held'; end if;

  if p_form = 'intake' then
    insert into public.nyala_intakes (reading, name, email, answers, source, channel, client_hash, status)
    values (p_row->>'reading', p_row->>'name', p_row->>'email', coalesce(p_row->'answers', '{}'), coalesce(p_row->'source', '{}'), p_row->>'channel', p_client, verdict)
    returning id into saved;
  elsif p_form = 'contact' then
    insert into public.nyala_messages (name, email, message, source, channel, client_hash, status)
    values (p_row->>'name', p_row->>'email', p_row->>'message', coalesce(p_row->'source', '{}'), p_row->>'channel', p_client, verdict)
    returning id into saved;
  else
    raise exception 'unknown form';
  end if;
  if p_pass is not null then insert into public.nyala_form_passes (pass_id) values (p_pass); end if;
  delete from public.nyala_form_passes where used_at < now() - interval '1 day';
  return jsonb_build_object('result', 'saved', 'id', saved, 'status', verdict, 'alert', alert);
end $$;

revoke all on function public.nyala_note_blocked(jsonb), public.nyala_save_form(text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.nyala_note_blocked(jsonb), public.nyala_save_form(text, jsonb, text, text) to service_role;

-- For the reader and whoever runs the ads: every booking and message with its ad, and the totals per ad. The credit
-- goes to the last ad or link before they wrote; first_* is the one that first brought them, when they let us remember.
create view public.nyala_leads with (security_invoker = true) as
select l.*, l.source->>'utm_source' as ad_source, l.source->>'utm_medium' as ad_medium, l.source->>'utm_campaign' as campaign,
  l.source->>'utm_term' as ad_set, l.source->>'utm_content' as ad, l.source->>'landing_page' as first_page, l.source->>'referrer' as came_from,
  l.source->'first'->>'utm_source' as first_source, l.source->'first'->>'utm_campaign' as first_campaign, l.source->>'visits' as visits,
  coalesce(l.source->>'gclid', l.source->>'gbraid', l.source->>'wbraid') as google_click, l.source->>'fbclid' as facebook_click
from (select 'booking' as kind, id, created_at, status, name, email, reading, channel, source from public.nyala_intakes
      union all select 'message', id, created_at, status, name, email, null, channel, source from public.nyala_messages) l;

create view public.nyala_ad_results with (security_invoker = true) as
select date_trunc('month', created_at)::date as month, coalesce(channel, 'Unknown') as channel, ad_source, campaign, ad_set, ad,
  count(*) filter (where kind = 'booking') as bookings, count(*) filter (where kind = 'message') as messages
from public.nyala_leads where status not in ('spam', 'held') group by 1, 2, 3, 4, 5, 6;

revoke all on table public.nyala_leads, public.nyala_ad_results from anon, authenticated;
