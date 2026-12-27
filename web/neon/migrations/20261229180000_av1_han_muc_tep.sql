-- AV1 (ASVS 5.2.4): mỗi học sinh, mỗi học kỳ tối đa 30 tệp và 300 MB bài làm. `media_giu_cho` giữ chỗ lúc xin tải lên
-- và được hỏi lại lúc xác nhận; trigger chặn ở CSDL. Tệp chưa xác nhận có trần riêng (60 chỗ, 1 GiB trong 24 giờ), không trừ
-- vào hạn mức, để mạng chập chờn không làm học sinh mất lượt.
-- Web chạy được khi migration chưa chạy (không hỏi được thì cho qua). Chạy lại được.
create table if not exists app.media_giu (
  path          text primary key,
  membership_id uuid not null references public.membership (id) on delete cascade,
  attempt_id    uuid not null references public.attempt (id) on delete cascade,
  bytes         bigint not null check (bytes > 0 and bytes <= 31457280),
  luc           timestamptz not null default now()
);
create index if not exists media_giu_membership_idx on app.media_giu (membership_id);
revoke all on table app.media_giu from public, anonymous, authenticated;

create or replace function app.hoc_ky_cua_luot(p_attempt uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select c.term_id from public.attempt a join public.challenge h on h.id = a.challenge_id join public.club c on c.id = h.club_id
   where a.id = p_attempt
$$;
revoke all on function app.hoc_ky_cua_luot(uuid) from public, anonymous, authenticated;

create or replace function public.media_giu_cho(p_name text, p_bytes bigint) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare v_att uuid := public.media_attempt_of(p_name); v_ms uuid; v_ky uuid; v_so integer; v_byte bigint;
begin
  select a.membership_id into v_ms from public.attempt a where a.id = v_att and public.my_student_membership(a.membership_id);
  -- Không phải bài của người gọi: `media_upload_ok` quyết, hàm này không giữ gì.
  if v_ms is null or p_bytes is null or p_bytes <= 0 or p_bytes > 31457280
     or exists (select 1 from public.media_object m where m.path = p_name) then
    return true;
  end if;
  perform 1 from public.membership m where m.id = v_ms for update;
  delete from app.media_giu g where g.membership_id = v_ms and g.luc < now() - interval '24 hours';
  v_ky := app.hoc_ky_cua_luot(v_att);
  select count(*), coalesce(sum(o.size_bytes), 0) into v_so, v_byte
    from public.media_object o join public.attempt a on a.id = o.attempt_id
   where a.membership_id = v_ms and app.hoc_ky_cua_luot(a.id) = v_ky;
  if v_so >= 30 or v_byte + p_bytes > 314572800 then
    return false;
  end if;
  -- Đường dẫn đã giữ chỗ (lúc xác nhận) thì không tính trần chưa xác nhận lần nữa.
  if not exists (select 1 from app.media_giu g where g.path = p_name) then
    select count(*), coalesce(sum(g.bytes), 0) into v_so, v_byte from app.media_giu g
     where g.membership_id = v_ms and not exists (select 1 from public.media_object o where o.path = g.path);
    if v_so >= 60 or v_byte + p_bytes > 1073741824 then
      return false;
    end if;
  end if;
  insert into app.media_giu (path, membership_id, attempt_id, bytes) values (p_name, v_ms, v_att, p_bytes)
  on conflict (path) do update set bytes = excluded.bytes;
  return true;
end $$;
revoke all on function public.media_giu_cho(text, bigint) from public, anonymous;
grant execute on function public.media_giu_cho(text, bigint) to authenticated, service_role;

create or replace function app.chan_han_muc_tep() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_ms uuid; v_ky uuid; v_so integer; v_byte bigint;
begin
  if exists (select 1 from public.media_object m where m.path = new.path) then
    return new;
  end if;
  -- Khoá dòng thành viên để hai lượt song song của cùng một học sinh xếp hàng.
  select a.membership_id into v_ms from public.attempt a where a.id = new.attempt_id;
  perform 1 from public.membership m where m.id = v_ms for update;
  v_ky := app.hoc_ky_cua_luot(new.attempt_id);
  select count(*), coalesce(sum(m.size_bytes), 0) into v_so, v_byte
    from public.media_object m join public.attempt a on a.id = m.attempt_id
   where a.membership_id = v_ms and app.hoc_ky_cua_luot(a.id) = v_ky;
  if v_so >= 30 or v_byte + new.size_bytes > 314572800 then
    raise exception 'media_het_han_muc' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app.chan_han_muc_tep() from public, anonymous;
drop trigger if exists media_object_han_muc on public.media_object;
create trigger media_object_han_muc before insert on public.media_object
  for each row execute function app.chan_han_muc_tep();
