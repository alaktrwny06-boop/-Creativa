-- بدء 2027: قاعدة البيانات
-- شغّلي هذا الملف مرة واحدة في Supabase: SQL Editor ← New query ← الصقي ← Run

-- 1) جدول بيانات كل مستخدم (صف واحد لكل حساب)
create table if not exists public.planner_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);

alter table public.planner_state enable row level security;

-- كل مستخدم يرى ويعدّل بياناته فقط
drop policy if exists "own row: select" on public.planner_state;
drop policy if exists "own row: insert" on public.planner_state;
drop policy if exists "own row: update" on public.planner_state;
drop policy if exists "own row: delete" on public.planner_state;
create policy "own row: select" on public.planner_state for select using (auth.uid() = user_id);
create policy "own row: insert" on public.planner_state for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.planner_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own row: delete" on public.planner_state for delete using (auth.uid() = user_id);

-- 2) صور لوحة الأحلام: مجلد خاص لكل مستخدم داخل حاوية خاصة
insert into storage.buckets (id, name, public)
values ('board', 'board', false)
on conflict (id) do nothing;

drop policy if exists "board: own files read" on storage.objects;
drop policy if exists "board: own files write" on storage.objects;
drop policy if exists "board: own files update" on storage.objects;
drop policy if exists "board: own files delete" on storage.objects;
create policy "board: own files read" on storage.objects for select
  using (bucket_id = 'board' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "board: own files write" on storage.objects for insert
  with check (bucket_id = 'board' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "board: own files update" on storage.objects for update
  using (bucket_id = 'board' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "board: own files delete" on storage.objects for delete
  using (bucket_id = 'board' and (storage.foldername(name))[1] = auth.uid()::text);

-- 3) حذف الحساب من داخل التطبيق (تشترطه Apple لأي تطبيق فيه تسجيل حساب)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from storage.objects where bucket_id = 'board' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from public.planner_state where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
