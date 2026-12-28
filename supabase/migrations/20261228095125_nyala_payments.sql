-- Paying by QR (pay.html): the client pays in their own bank or e-wallet app and types in the receipt's reference number;
-- the assistant finds the payment in the business's own app, then marks it paid on the admin page. No money and no card or
-- bank details pass through here. Shut to anon and authenticated, like the rest.

-- The booking's code: 8 letters and digits nobody confuses (no 0, 1, I or O). The client writes it in the payment's note, and
-- it opens their payment page, which shows only the reading, its price and whether it is paid.
create function public.nyala_pay_code() returns text
language sql volatile security invoker set search_path = '' as $$
  select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (get_byte(b, i) & 31) + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as b) r, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) i; -- the uuid's fully random bytes
$$;

alter table public.nyala_intakes
  add column pay_code text not null default public.nyala_pay_code() unique check (pay_code ~ '^[2-9A-HJ-NP-Z]{8}$'),
  add column pay_state text not null default 'unpaid' check (pay_state in ('unpaid', 'sent', 'paid')),
  add column pay_reference text check (pay_reference ~ '^[A-Z0-9]{4,40}$'),
  add column pay_sent_at timestamptz,
  add column paid_at timestamptz,
  add column paid_by text check (char_length(paid_by) <= 100);
comment on column public.nyala_intakes.pay_state is
  'unpaid; sent: the client says they have paid and gave pay_reference, not checked yet; paid: checked by paid_by on the admin page.';
create index nyala_intakes_pay_sent_idx on public.nyala_intakes (created_at desc) where pay_state = 'sent';
create index nyala_intakes_pay_reference_idx on public.nyala_intakes (pay_reference) where pay_reference is not null;

-- a form sent twice (its first answer was lost on the way) still gets its booking's code
alter table public.nyala_form_passes add column intake_id bigint references public.nyala_intakes (id) on delete set null;
create index nyala_form_passes_intake_id_idx on public.nyala_form_passes (intake_id);

-- as in nyala_flood_guard, and now it answers with the booking's code
create or replace function public.nyala_save_form(p_form text, p_row jsonb, p_client text, p_pass text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  g public.nyala_guard;
  mine integer; ten integer; hourly integer;
  verdict text := 'new'; why text; saved bigint; code text; flood boolean; alert boolean := false;
begin
  if not pg_catalog.pg_try_advisory_xact_lock(726100128) then return jsonb_build_object('result', 'busy'); end if;
  -- the same form sent twice (a lost reply, a second press): it is already here
  if p_pass is not null and exists (select 1 from public.nyala_form_passes where pass_id = p_pass) then
    return jsonb_build_object('result', 'duplicate', 'code',
      (select i.pay_code from public.nyala_form_passes p join public.nyala_intakes i on i.id = p.intake_id where p.pass_id = p_pass));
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
    returning id, pay_code into saved, code;
  elsif p_form = 'contact' then
    insert into public.nyala_messages (name, email, message, source, channel, client_hash, status)
    values (p_row->>'name', p_row->>'email', p_row->>'message', coalesce(p_row->'source', '{}'), p_row->>'channel', p_client, verdict)
    returning id into saved;
  else
    raise exception 'unknown form';
  end if;
  if p_pass is not null then insert into public.nyala_form_passes (pass_id, intake_id) values (p_pass, case when p_form = 'intake' then saved end); end if;
  delete from public.nyala_form_passes where used_at < now() - interval '1 day';
  return jsonb_build_object('result', 'saved', 'id', saved, 'status', verdict, 'alert', alert, 'code', code);
end $$;

-- The payment page: what a code is for, and, with a reference number, "I've paid". A payment already checked stays as it is.
-- first: this is the first time they say so, which is when the reader's side is told.
create function public.nyala_pay(p_code text, p_reference text default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare b public.nyala_intakes; before text;
begin
  select * into b from public.nyala_intakes where pay_code = p_code and status <> 'spam' for update;
  if b.id is null then return jsonb_build_object('found', false); end if;
  before := b.pay_state;
  if p_reference is not null and before <> 'paid' then
    update public.nyala_intakes set pay_state = 'sent', pay_reference = p_reference, pay_sent_at = now() where id = b.id returning * into b;
  end if;
  return jsonb_build_object('found', true, 'reading', b.reading, 'format', b.answers->>'tarot_format', 'state', b.pay_state,
    'first', before = 'unpaid' and b.pay_state = 'sent');
end $$;

-- the same columns as before, with pay_state added at the end
create or replace view public.nyala_leads with (security_invoker = true) as
select l.kind, l.id, l.created_at, l.status, l.name, l.email, l.reading, l.channel, l.source,
  l.source->>'utm_source' as ad_source, l.source->>'utm_medium' as ad_medium, l.source->>'utm_campaign' as campaign,
  l.source->>'utm_term' as ad_set, l.source->>'utm_content' as ad, l.source->>'landing_page' as first_page, l.source->>'referrer' as came_from,
  l.source->'first'->>'utm_source' as first_source, l.source->'first'->>'utm_campaign' as first_campaign, l.source->>'visits' as visits,
  coalesce(l.source->>'gclid', l.source->>'gbraid', l.source->>'wbraid') as google_click, l.source->>'fbclid' as facebook_click,
  l.pay_state
from (select 'booking' as kind, id, created_at, status, name, email, reading, channel, source, pay_state from public.nyala_intakes
      union all select 'message', id, created_at, status, name, email, null, channel, source, null from public.nyala_messages) l;

-- The admin page. The Payments tab ("payments") lists what clients say they have paid, wherever the booking itself stands.
create or replace function public.nyala_admin_list(p_token text, p_status text, p_before timestamptz default null, p_quiet boolean default false) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me jsonb := public.nyala_admin_me(p_token, p_quiet); items jsonb;
begin
  if me is null then return null; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') into items from (
    select kind, id, created_at, name, reading, pay_state from public.nyala_leads
    where case when p_status = 'payments' then pay_state = 'sent' and status <> 'spam' else status = p_status end
      and (p_before is null or created_at < p_before) order by created_at desc limit 51) x;
  return jsonb_build_object('me', me, 'items', case when jsonb_array_length(items) > 50 then items - 50 else items end, 'more', jsonb_array_length(items) > 50,
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.nyala_leads group by status
      union all select 'payments', count(*) from public.nyala_leads where pay_state = 'sent' and status <> 'spam' having count(*) > 0) c));
end $$;

create or replace function public.nyala_admin_item(p_token text, p_kind text, p_id bigint) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if public.nyala_admin_me(p_token) is null then return null; end if;
  if p_kind = 'booking' then
    return jsonb_build_object('item', (select jsonb_build_object('kind', 'booking', 'id', b.id, 'created_at', b.created_at, 'status', b.status,
      'name', b.name, 'email', b.email, 'reading', b.reading, 'answers', b.answers,
      'pay', jsonb_build_object('code', b.pay_code, 'state', b.pay_state, 'reference', b.pay_reference, 'sent_at', b.pay_sent_at, 'paid_at', b.paid_at, 'paid_by', b.paid_by,
        -- the same receipt given for another booking too
        'used_by', (select o.name from public.nyala_intakes o where o.pay_reference = b.pay_reference and o.id <> b.id and o.status <> 'spam' order by o.id limit 1)))
      from public.nyala_intakes b where b.id = p_id));
  end if;
  return jsonb_build_object('item', (select jsonb_build_object('kind', 'message', 'id', id, 'created_at', created_at, 'status', status,
    'name', name, 'email', email, 'message', message) from public.nyala_messages where id = p_id));
end $$;

create function public.nyala_admin_pay(p_token text, p_id bigint, p_state text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me jsonb := public.nyala_admin_me(p_token);
begin
  if me is null then return null; end if;
  if p_state in ('unpaid', 'sent', 'paid') then
    update public.nyala_intakes set pay_state = p_state, paid_at = case when p_state = 'paid' then now() end,
      paid_by = case when p_state = 'paid' then me->>'name' end where id = p_id;
  end if;
  return public.nyala_admin_item(p_token, 'booking', p_id);
end $$;

revoke all on function public.nyala_pay_code(), public.nyala_pay(text, text), public.nyala_admin_pay(text, bigint, text) from public, anon, authenticated;
grant execute on function public.nyala_pay_code(), public.nyala_pay(text, text), public.nyala_admin_pay(text, bigint, text) to service_role;
