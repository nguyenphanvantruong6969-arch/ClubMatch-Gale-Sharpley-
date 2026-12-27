-- AV1 (ASVS 5.2.4): mỗi học sinh tối đa 30 tệp và 300 MB bài làm. `media_con_cho` để web hỏi trước (và hỏi lại lúc xác nhận,
-- vì hai lượt tải song song); trigger chặn ở CSDL. Web chạy được khi migration chưa chạy (không hỏi được thì cho qua). Chạy lại được.
create or replace function app.han_muc_tep(p_membership uuid, out so integer, out byte bigint)
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer, coalesce(sum(m.size_bytes), 0)::bigint
    from public.media_object m join public.attempt a on a.id = m.attempt_id
   where a.membership_id = p_membership
$$;
revoke all on function app.han_muc_tep(uuid) from public, anonymous, authenticated;

create or replace function public.media_con_cho(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select h.so < 30 and h.byte < 314572800
                     from public.attempt a, lateral app.han_muc_tep(a.membership_id) h
                    where a.id = public.media_attempt_of(p_name) and public.my_student_membership(a.membership_id)), true)
$$;
revoke all on function public.media_con_cho(text) from public, anonymous;
grant execute on function public.media_con_cho(text) to authenticated, service_role;

create or replace function app.chan_han_muc_tep() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_ms uuid; v_so integer; v_byte bigint;
begin
  if exists (select 1 from public.media_object m where m.path = new.path) then
    return new;
  end if;
  -- Khoá dòng thành viên để hai lượt song song của cùng một học sinh xếp hàng.
  select a.membership_id into v_ms from public.attempt a where a.id = new.attempt_id;
  perform 1 from public.membership m where m.id = v_ms for update;
  select h.so, h.byte into v_so, v_byte from app.han_muc_tep(v_ms) h;
  if v_so >= 30 or v_byte + new.size_bytes > 314572800 then
    raise exception 'media_het_han_muc' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app.chan_han_muc_tep() from public, anonymous;
drop trigger if exists media_object_han_muc on public.media_object;
create trigger media_object_han_muc before insert on public.media_object
  for each row execute function app.chan_han_muc_tep();
