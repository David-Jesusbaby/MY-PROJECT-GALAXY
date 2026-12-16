-- Replace this placeholder with the admin's registered email before running.
-- Run once in the Supabase SQL Editor after that account has signed up.
-- This sets trusted app_metadata; the public signup form cannot grant this role.
do $$
declare
  target_email text := 'davidjesusbaby7@gmail.com';
begin
  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
  where lower(email) = lower(target_email);

  if not found then
    raise exception 'No Supabase user found for %. Register that email first, then run this script again.', target_email;
  end if;
end;
$$;

select email, raw_app_meta_data ->> 'role' as role
from auth.users
where lower(email) = lower('davidjesusbaby7@gmail.com');
