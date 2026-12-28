create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  role text not null default 'member'
    check (role in ('admin','member','accountant','secretary'))
);

alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;

-- Each person can read only their own row. Nobody can change roles from the website.
create policy "read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

-- Every new user starts as a member
create function public.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;

create trigger on_user_created after insert on auth.users
  for each row execute function public.new_profile();
