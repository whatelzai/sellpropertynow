-- Future server-side form import. No public intake while the form is disabled.
create table public.seller_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_location text not null check (length(trim(property_location)) between 1 and 250),
  preferred_timeline text check (length(preferred_timeline) <= 150),
  contact_details text not null check (length(trim(contact_details)) between 1 and 250),
  google_response_id text unique
);

alter table public.seller_enquiries enable row level security;
revoke all on public.seller_enquiries from public, anon, authenticated, service_role;
grant insert on public.seller_enquiries to service_role;

-- Fail the migration if client roles have access. Remove the synthetic test row.
do $$
declare
  test_id uuid := gen_random_uuid();
begin
  if has_table_privilege('anon', 'public.seller_enquiries', 'SELECT, INSERT, UPDATE, DELETE')
     or has_table_privilege('authenticated', 'public.seller_enquiries', 'SELECT, INSERT, UPDATE, DELETE')
     or not has_table_privilege('service_role', 'public.seller_enquiries', 'INSERT')
     or not (select relrowsecurity from pg_class where oid = 'public.seller_enquiries'::regclass)
  then
    raise exception 'Unexpected seller enquiry permissions';
  end if;
  insert into public.seller_enquiries (id, property_location, contact_details)
    values (test_id, 'Test', 'test@example.invalid');
  delete from public.seller_enquiries where id = test_id;
  if not found then raise exception 'Enquiry write check failed'; end if;
end $$;
