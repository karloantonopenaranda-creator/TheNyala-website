-- Each form is also copied to GoHighLevel, where the reader's assistant works (supabase/functions/nyala-submit/crm.ts). crm says
-- how far that copy has come: when it was last tried (at), the contact and the card made there, and when it was finished (done).
-- It stays null for forms from before this, and for those held in a flood: neither is copied.
alter table public.nyala_intakes add column crm jsonb check (jsonb_typeof(crm) = 'object');
alter table public.nyala_messages add column crm jsonb check (jsonb_typeof(crm) = 'object');
comment on column public.nyala_intakes.crm is 'The copy in GoHighLevel: at (last try), contact, card, done. Null: not copied.';
comment on column public.nyala_messages.crm is 'The copy in GoHighLevel: at (last try), contact, card, done. Null: not copied.';

create function public.nyala_crm_keep(p_kind text, p_id bigint, p_crm jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_kind = 'booking' then update public.nyala_intakes set crm = p_crm where id = p_id;
  else update public.nyala_messages set crm = p_crm where id = p_id; end if;
end $$;

-- Up to ten forms of the last two weeks whose copy wasn't finished, the longest untried first. Taking them marks them as tried
-- now, in the same step, so two visitors at the same moment never have the same form copied twice.
create function public.nyala_crm_waiting() returns jsonb
language sql volatile security invoker set search_path = '' as $$
  with b as (
    update public.nyala_intakes i set crm = i.crm || jsonb_build_object('at', now())
    where i.id in (select w.id from public.nyala_intakes w where w.crm is not null and w.crm->>'done' is null and w.status <> 'spam' and w.created_at > now() - interval '14 days'
                     and (w.crm->>'at')::timestamptz < now() - interval '5 minutes' order by (w.crm->>'at')::timestamptz limit 5)
      and (i.crm->>'at')::timestamptz < now() - interval '5 minutes'
    returning i.*
  ), m as (
    update public.nyala_messages i set crm = i.crm || jsonb_build_object('at', now())
    where i.id in (select w.id from public.nyala_messages w where w.crm is not null and w.crm->>'done' is null and w.status <> 'spam' and w.created_at > now() - interval '14 days'
                     and (w.crm->>'at')::timestamptz < now() - interval '5 minutes' order by (w.crm->>'at')::timestamptz limit 5)
      and (i.crm->>'at')::timestamptz < now() - interval '5 minutes'
    returning i.*
  )
  select coalesce(jsonb_agg(x.item), '[]') from (
    select jsonb_build_object('kind', 'booking', 'id', id, 'name', name, 'email', email, 'status', status, 'channel', channel, 'reading', reading,
      'answers', answers, 'pay_code', pay_code, 'pay_reference', pay_reference, 'crm', crm) as item from b
    union all
    select jsonb_build_object('kind', 'message', 'id', id, 'name', name, 'email', email, 'status', status, 'channel', channel, 'message', message, 'crm', crm) from m) x;
$$;

revoke execute on function public.nyala_crm_keep(text, bigint, jsonb), public.nyala_crm_waiting() from public, anon, authenticated;
grant execute on function public.nyala_crm_keep(text, bigint, jsonb), public.nyala_crm_waiting() to service_role;
