alter table public.profiles add column look text not null default 'dots' check (look in ('dots','hearts','stripes','night','garden','checks','stars')), add column hidden boolean not null default false, add column share_stats boolean not null default false;
alter table public.albums add column about text not null default '' check (char_length(about) <= 200);
alter table public.time_capsules add column photo text check (photo is null or (char_length(photo) <= 120 and split_part(photo, '/', 1) = sender::text));

create function private.can_see(p uuid, is_hidden boolean) returns boolean language sql stable security definer set search_path to '' as $$
  select p = (select auth.uid())
    or exists (select 1 from public.blocks b where b.blocker = (select auth.uid()) and b.blocked = p)
    or (not exists (select 1 from public.blocks b where b.blocker = p and b.blocked = (select auth.uid()))
        and (not is_hidden or exists (select 1 from public.friends f where (f.requester = p and f.addressee = (select auth.uid())) or (f.addressee = p and f.requester = (select auth.uid()))))) $$;
revoke all on function private.can_see(uuid, boolean) from public; grant execute on function private.can_see(uuid, boolean) to authenticated;
drop policy "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (private.can_see(id, hidden));

create function private.shares_stats(p uuid) returns boolean language sql stable security definer set search_path to '' as $$ select exists (select 1 from public.profiles x where x.id = p and x.share_stats) $$;
revoke all on function private.shares_stats(uuid) from public; grant execute on function private.shares_stats(uuid) to authenticated;
create policy "friends see shared stats" on public.user_stats for select to authenticated using (private.are_friends(id, (select auth.uid())) and private.shares_stats(id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('capsules', 'capsules', false, 3145728, array['image/jpeg','image/png']);
create policy "add capsule files" on storage.objects for insert to authenticated with check (bucket_id = 'capsules' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "see capsule files" on storage.objects for select to authenticated using (bucket_id = 'capsules' and (split_part(name, '/', 1) = (select auth.uid())::text or exists (select 1 from public.time_capsules c where c.photo = name and c.recipient = (select auth.uid()) and c.unlock_at <= now())));
create policy "remove capsule files" on storage.objects for delete to authenticated using (bucket_id = 'capsules' and split_part(name, '/', 1) = (select auth.uid())::text);
