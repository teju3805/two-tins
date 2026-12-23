alter table public.profiles add column bio text not null default '' check (char_length(bio) <= 160);
alter table public.profiles add column wear text not null default '' check (wear ~ '^[a-z0-9,]{0,40}$');
alter table public.album_members add column created_at timestamptz not null default now();
revoke update on public.album_members, public.room_invites, public.time_capsules from authenticated;

create table public.blocks (blocker uuid not null default auth.uid() references public.profiles(id) on delete cascade, blocked uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (blocker, blocked), check (blocker <> blocked));
create index blocks_blocked on public.blocks(blocked);
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated; grant select, insert, delete on public.blocks to authenticated;
create policy "own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "block someone" on public.blocks for insert to authenticated with check (blocker = (select auth.uid()));
create policy "unblock someone" on public.blocks for delete to authenticated using (blocker = (select auth.uid()));
create function private.blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path to '' as $$ select exists (select 1 from public.blocks x where (x.blocker = a and x.blocked = b) or (x.blocker = b and x.blocked = a)) $$;
revoke all on function private.blocked(uuid, uuid) from public; grant execute on function private.blocked(uuid, uuid) to authenticated;
create function private.on_block() returns trigger language plpgsql security definer set search_path to '' as $$ begin
  delete from public.friends f where (f.requester = new.blocker and f.addressee = new.blocked) or (f.requester = new.blocked and f.addressee = new.blocker);
  delete from public.room_invites i where (i.sender = new.blocker and i.recipient = new.blocked) or (i.sender = new.blocked and i.recipient = new.blocker);
  delete from public.album_members m using public.albums a where m.album = a.id and ((a.owner = new.blocker and m.member = new.blocked) or (a.owner = new.blocked and m.member = new.blocker));
  return new; end $$;
revoke all on function private.on_block() from public;
create trigger on_block after insert on public.blocks for each row execute function private.on_block();
drop policy "ask to be friends" on public.friends;
create policy "ask to be friends" on public.friends for insert to authenticated with check (requester = (select auth.uid()) and not accepted and not private.blocked(requester, addressee));

create table public.presence (id uuid primary key default auth.uid() references public.profiles(id) on delete cascade, at timestamptz not null default now(), doing text not null default '' check (char_length(doing) <= 40), code text check (code ~ '^[a-z0-9]{10}$'));
alter table public.presence enable row level security;
revoke all on public.presence from anon, authenticated; grant select, insert, delete on public.presence to authenticated; grant update (at, doing, code) on public.presence to authenticated;
create policy "friends see presence" on public.presence for select to authenticated using (id = (select auth.uid()) or private.are_friends(id, (select auth.uid())));
create policy "set presence" on public.presence for insert to authenticated with check (id = (select auth.uid()));
create policy "move presence" on public.presence for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "go quiet" on public.presence for delete to authenticated using (id = (select auth.uid()));
create function private.stamp() returns trigger language plpgsql set search_path to '' as $$ begin new.at := now(); return new; end $$;
create trigger stamp before insert or update on public.presence for each row execute function private.stamp();

create table public.reports (id uuid primary key default gen_random_uuid(), reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade, target uuid not null references public.profiles(id) on delete cascade, reason text not null check (char_length(reason) between 1 and 500), created_at timestamptz not null default now());
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated; grant insert (target, reason) on public.reports to authenticated;
create policy "report someone" on public.reports for insert to authenticated with check (reporter = (select auth.uid()));
create index reports_target on public.reports(target); create index reports_reporter on public.reports(reporter);

create table public.feedback (id uuid primary key default gen_random_uuid(), body text not null check (char_length(body) between 1 and 1000), created_at timestamptz not null default now());
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated; grant insert (body) on public.feedback to anon, authenticated;
create policy "leave feedback" on public.feedback for insert to anon, authenticated with check (char_length(body) between 1 and 1000);

create function public.delete_my_account() returns void language sql security definer set search_path to '' as $$ delete from auth.users where id = (select auth.uid()) $$;
revoke all on function public.delete_my_account() from public, anon; grant execute on function public.delete_my_account() to authenticated;
