create schema spn_private;
revoke all on schema spn_private from public, anon, authenticated;
create table spn_private.admins (
  slot smallint primary key check (slot between 1 and 4),
  email text unique not null check (email = lower(trim(email)) and email <> '')
);
alter table spn_private.admins enable row level security;
revoke all on spn_private.admins from public, anon, authenticated;

create function spn_private.check_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google'
    or not exists (select from spn_private.admins where email = lower(new.email)) then
    raise exception 'Registration restricted';
  end if;
  return new;
end $$;
revoke all on function spn_private.check_signup() from public, anon, authenticated;
create trigger spn_signup before insert on auth.users
for each row execute function spn_private.check_signup();

create function public.is_spn_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from auth.users u
    join spn_private.admins a on a.email = lower(u.email)
    join auth.identities i on i.user_id = u.id and i.provider = 'google'
    where u.id = auth.uid() and u.email_confirmed_at is not null
      and lower(i.identity_data->>'email') = a.email
      and i.identity_data->>'email_verified' = 'true'
      and u.raw_app_meta_data->>'provider' = 'google'
  )
$$;
revoke all on function public.is_spn_admin() from public, anon;
grant execute on function public.is_spn_admin() to authenticated;
