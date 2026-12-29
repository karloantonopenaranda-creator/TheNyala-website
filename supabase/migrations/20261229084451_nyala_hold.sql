-- reCAPTCHA: when Google isn't sure that a person sent a form, nyala-submit sends hold: true in the row and the form is kept
-- under Held instead of New. nyala_save_form as in nyala_pay_first, plus that and "crowded", which says whether the form would
-- have been held anyway because of too many others: those are not announced one by one. Its grants stay as they were.
create or replace function public.nyala_save_form(p_form text, p_row jsonb, p_client text, p_pass text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  g public.nyala_guard;
  mine integer; ten integer; hourly integer;
  verdict text := 'new'; why text; saved bigint; code text; flood boolean; alert boolean := false; crowded boolean;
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
  crowded := flood or mine >= g.per_connection;
  if crowded or coalesce((p_row->>'hold')::boolean, false) then verdict := 'held'; end if;

  if p_form = 'intake' then
    insert into public.nyala_intakes (reading, name, email, answers, source, channel, client_hash, status, pay_reference, pay_state, pay_sent_at)
    values (p_row->>'reading', p_row->>'name', p_row->>'email', coalesce(p_row->'answers', '{}'), coalesce(p_row->'source', '{}'), p_row->>'channel', p_client, verdict,
      p_row->>'pay_reference', case when p_row->>'pay_reference' is null then 'unpaid' else 'sent' end, case when p_row->>'pay_reference' is not null then now() end)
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
  return jsonb_build_object('result', 'saved', 'id', saved, 'status', verdict, 'alert', alert, 'code', code, 'crowded', crowded);
end $$;
