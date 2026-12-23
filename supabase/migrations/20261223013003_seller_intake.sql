alter table public.seller_enquiries
  add column answers jsonb not null default '{}',
  add column pic text not null default 'Terrence' check(pic in ('Terrence','Emily')),
  add column status text not null default 'New' check(status in ('New','Contacted','In discussion','Closed'));

grant select, update(pic,status) on public.seller_enquiries to authenticated;
create policy read_leads on public.seller_enquiries for select to authenticated
  using ((select public.is_spn_admin()));
create policy manage_leads on public.seller_enquiries for update to authenticated
  using ((select public.is_spn_admin())) with check ((select public.is_spn_admin()));
create index seller_inbox on public.seller_enquiries (created_at desc,id desc);

-- Slot 4 is reserved for Emily. A locked row serialises concurrent allocations.
create table spn_private.routing (
  singleton boolean primary key default true check(singleton),
  next_pic text not null default 'Terrence'
);
insert into spn_private.routing default values;
create table spn_private.intake_limits (
  fingerprint text primary key,
  started timestamptz not null default now(),
  attempts integer not null default 1
);
revoke all on spn_private.routing, spn_private.intake_limits from public,anon,authenticated;
create function public.submit_seller(data jsonb, fingerprint_key text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  lead uuid;
  owner_name text := 'Terrence';
  hits integer;
begin
  delete from spn_private.intake_limits where started < now() - interval '1 hour';
  insert into spn_private.intake_limits as limits(fingerprint) values(fingerprint_key)
    on conflict(fingerprint) do update set attempts = limits.attempts + 1
    returning attempts into hits;
  if hits > 10 then return null; end if;
  if exists(select from spn_private.admins where slot=4) then
    select next_pic into owner_name from spn_private.routing where singleton for update;
    update spn_private.routing set next_pic = case owner_name when 'Terrence' then 'Emily' else 'Terrence' end;
  end if;
  insert into public.seller_enquiries(property_location,contact_details,preferred_timeline,answers,pic)
    values(data->>'address',data->>'phone',data->>'timeline',data,owner_name)
    returning id into lead;
  return lead;
end $$;
revoke all on function public.submit_seller(jsonb,text) from public,anon,authenticated;
grant execute on function public.submit_seller(jsonb,text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('seller-files','seller-files',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy lead_files on storage.objects for select to authenticated
  using(bucket_id='seller-files' and (select public.is_spn_admin()));
