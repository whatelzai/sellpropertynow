-- Resolve the active allowlist at send time without copying addresses to app config.
grant usage on schema spn_private to service_role;
grant select(email) on spn_private.admins to service_role;

create function public.spn_notification_recipients()
returns text[] language sql stable security invoker set search_path = '' as $$
  select coalesce(array_agg(email order by email), '{}'::text[])
  from spn_private.admins
$$;
revoke all on function public.spn_notification_recipients() from public, anon, authenticated;
grant execute on function public.spn_notification_recipients() to service_role;

do $$
begin
  if has_function_privilege('anon','public.spn_notification_recipients()','execute')
     or has_function_privilege('authenticated','public.spn_notification_recipients()','execute')
     or not has_function_privilege('service_role','public.spn_notification_recipients()','execute')
  then raise exception 'Unexpected notification recipient permissions';
  end if;
end $$;
