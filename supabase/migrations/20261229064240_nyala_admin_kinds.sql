-- The admin page shows bookings and contact messages apart. p_kind ('booking' or 'message') narrows the list and its counts to
-- one of them; without it both come back together, as before. "waiting" says how many of each still need someone: new, held,
-- or a payment to check.
drop function public.nyala_admin_list(text, text, timestamptz, boolean);
create function public.nyala_admin_list(p_token text, p_status text, p_before timestamptz default null, p_quiet boolean default false, p_kind text default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me jsonb := public.nyala_admin_me(p_token, p_quiet); items jsonb;
begin
  if me is null then return null; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') into items from (
    select kind, id, created_at, name, reading, pay_state from public.nyala_leads
    where case when p_status = 'payments' then pay_state = 'sent' and status <> 'spam' else status = p_status end
      and (p_kind is null or kind = p_kind)
      and (p_before is null or created_at < p_before) order by created_at desc limit 51) x;
  return jsonb_build_object('me', me, 'items', case when jsonb_array_length(items) > 50 then items - 50 else items end, 'more', jsonb_array_length(items) > 50,
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (
      select status, count(*) n from public.nyala_leads where p_kind is null or kind = p_kind group by status
      union all select 'payments', count(*) from public.nyala_leads
        where pay_state = 'sent' and status <> 'spam' and (p_kind is null or kind = p_kind) having count(*) > 0) c),
    'waiting', (select jsonb_build_object('booking', count(*) filter (where kind = 'booking'), 'message', count(*) filter (where kind = 'message'))
      from public.nyala_leads where status in ('new', 'held') or (pay_state = 'sent' and status <> 'spam')));
end $$;
revoke all on function public.nyala_admin_list(text, text, timestamptz, boolean, text) from public, anon, authenticated;
grant execute on function public.nyala_admin_list(text, text, timestamptz, boolean, text) to service_role;
