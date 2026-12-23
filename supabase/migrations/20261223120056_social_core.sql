create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 16),
  tin text not null default 'mustard' check (tin in ('mustard','guava','pea','tomato','sea')),
  created_at timestamptz not null default now()
);
create table public.user_stats (
  id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}' check (pg_column_size(data) < 8000),
  updated_at timestamptz not null default now()
);
create table public.friends (
  requester uuid not null references public.profiles(id) on delete cascade,
  addressee uuid not null references public.profiles(id) on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (requester, addressee), check (requester <> addressee)
);
create unique index friends_pair on public.friends (least(requester, addressee), greatest(requester, addressee));
create index friends_addressee on public.friends (addressee);
create table public.room_invites (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9]{10}$'),
  room text not null check (char_length(room) between 1 and 28),
  created_at timestamptz not null default now(),
  unique (sender, recipient, code)
);
create index room_invites_recipient on public.room_invites (recipient);
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);
create index albums_owner on public.albums (owner);
create table public.album_members (
  album uuid not null references public.albums(id) on delete cascade,
  member uuid not null references public.profiles(id) on delete cascade,
  primary key (album, member)
);
create index album_members_member on public.album_members (member);
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album uuid not null references public.albums(id) on delete cascade,
  owner uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  path text not null unique,
  caption text not null default '' check (char_length(caption) <= 140),
  created_at timestamptz not null default now()
);
create index photos_album on public.photos (album, created_at desc);
create index photos_owner on public.photos (owner);
create table public.time_capsules (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  unlock_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index time_capsules_recipient on public.time_capsules (recipient);
create index time_capsules_sender on public.time_capsules (sender);

-- Helpers. They bypass row security on purpose so policies can look across tables without looping.
create function private.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friends f where f.accepted and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))) $$;
create function private.in_album(a uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.albums x where x.id = a and x.owner = (select auth.uid())) or exists (select 1 from public.album_members m where m.album = a and m.member = (select auth.uid())) $$;
create function private.owns_album(a uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.albums x where x.id = a and x.owner = (select auth.uid())) $$;
create function private.album_of(p text) returns uuid language sql immutable set search_path = '' as $$
  select case when split_part(p, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(p, '/', 1)::uuid end $$;
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

alter table public.profiles enable row level security;
alter table public.user_stats enable row level security;
alter table public.friends enable row level security;
alter table public.room_invites enable row level security;
alter table public.albums enable row level security;
alter table public.album_members enable row level security;
alter table public.photos enable row level security;
alter table public.time_capsules enable row level security;

-- Usernames, display names and tins are visible to signed-in people so friends can find each other.
create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "make own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "edit own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own stats" on public.user_stats for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "see own friendships" on public.friends for select to authenticated using ((select auth.uid()) in (requester, addressee));
create policy "ask to be friends" on public.friends for insert to authenticated with check (requester = (select auth.uid()) and not accepted);
create policy "accept a request" on public.friends for update to authenticated using (addressee = (select auth.uid())) with check (addressee = (select auth.uid()) and accepted);
create policy "end a friendship" on public.friends for delete to authenticated using ((select auth.uid()) in (requester, addressee));

create policy "see own invites" on public.room_invites for select to authenticated using ((select auth.uid()) in (sender, recipient));
create policy "invite friends" on public.room_invites for insert to authenticated with check (sender = (select auth.uid()) and private.are_friends(sender, recipient));
create policy "clear invites" on public.room_invites for delete to authenticated using ((select auth.uid()) in (sender, recipient));

create policy "see albums" on public.albums for select to authenticated using (owner = (select auth.uid()) or private.in_album(id));
create policy "make albums" on public.albums for insert to authenticated with check (owner = (select auth.uid()));
create policy "rename own albums" on public.albums for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "delete own albums" on public.albums for delete to authenticated using (owner = (select auth.uid()));
create policy "see members" on public.album_members for select to authenticated using (private.in_album(album));
create policy "add friends to own album" on public.album_members for insert to authenticated with check (private.owns_album(album) and private.are_friends((select auth.uid()), member));
create policy "remove members or leave" on public.album_members for delete to authenticated using (private.owns_album(album) or member = (select auth.uid()));

create policy "see album photos" on public.photos for select to authenticated using (private.in_album(album));
create policy "add photos" on public.photos for insert to authenticated with check (owner = (select auth.uid()) and private.in_album(album) and private.album_of(path) = album);
create policy "caption own photos" on public.photos for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()) and private.in_album(album) and private.album_of(path) = album);
create policy "remove photos" on public.photos for delete to authenticated using (owner = (select auth.uid()) or private.owns_album(album));

-- The recipient cannot read a capsule early. See public.waiting_capsules for the sealed list.
create policy "read opened or own capsules" on public.time_capsules for select to authenticated using (sender = (select auth.uid()) or (recipient = (select auth.uid()) and unlock_at <= now()));
create policy "send capsules" on public.time_capsules for insert to authenticated with check (sender = (select auth.uid()) and unlock_at > now() and (recipient = sender or private.are_friends(sender, recipient)));
create policy "take back capsules" on public.time_capsules for delete to authenticated using (sender = (select auth.uid()) and unlock_at > now());
create function public.waiting_capsules() returns table (id uuid, sender uuid, unlock_at timestamptz) language sql stable security definer set search_path = '' as $$
  select c.id, c.sender, c.unlock_at from public.time_capsules c where c.recipient = (select auth.uid()) and c.unlock_at > now() order by c.unlock_at $$;
revoke all on function public.waiting_capsules() from public, anon;
grant execute on function public.waiting_capsules() to authenticated;

revoke all on public.profiles, public.user_stats, public.friends, public.room_invites, public.albums, public.album_members, public.photos, public.time_capsules from anon;
grant select, insert, update, delete on public.profiles, public.user_stats, public.friends, public.room_invites, public.albums, public.album_members, public.photos, public.time_capsules to authenticated;
revoke update on public.friends from authenticated; grant update (accepted) on public.friends to authenticated;
revoke update on public.photos from authenticated; grant update (caption) on public.photos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', false, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "see album files" on storage.objects for select to authenticated using (bucket_id = 'photos' and private.in_album(private.album_of(name)));
create policy "add album files" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and private.in_album(private.album_of(name)) and split_part(name, '/', 2) = (select auth.uid())::text);
create policy "remove album files" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (split_part(name, '/', 2) = (select auth.uid())::text or private.owns_album(private.album_of(name))));
