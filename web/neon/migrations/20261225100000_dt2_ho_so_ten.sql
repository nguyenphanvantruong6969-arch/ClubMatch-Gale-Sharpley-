-- DT2 (diễn tập học kỳ 2026-12-23): tạo hồ sơ tên (public.profile) khi một người vào trường.
--
-- Trước đây không chỗ nào chèn public.profile, nên người vào bằng Google hay mã email không có tên ở những nơi chỉ đọc profile:
-- ô chọn giáo viên của CLB (hiện 8 ký tự đầu của mã), tác giả ghi chú bàn giao (QL2), người xác nhận tham gia (QL5), biên bản (BS3).
--
--  app.tao_ho_so_ten(user, org, vai)  chèn profile với tên của tài khoản đăng nhập. KHÔNG ghi đè hồ sơ đã có.
--      Học sinh có trong danh sách trường (roster_entry) hoặc vào bằng mã thì KHÔNG tạo: các danh sách ưu tiên profile rồi mới tới
--      roster, tạo ra là trường sửa chính tả trong danh sách sẽ không còn hiện.
-- Không đi vào phân bổ (CLAUDE.md rule 2).

create or replace function app.tao_ho_so_ten(p_user uuid, p_org uuid, p_vai text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_ten text;
  v_email text;
begin
  if p_user is null then return; end if;
  select left(btrim(coalesce(u.name, '')), 200), lower(coalesce(u.email, '')) into v_ten, v_email from neon_auth."user" u where u.id = p_user;
  if coalesce(v_ten, '') = '' then return; end if;
  if p_vai = 'student' and (v_email like '%@ma.clubmatch.invalid'
     or exists (select 1 from public.roster_entry r where r.org_id = p_org and (r.claimed_by = p_user or lower(r.email) = v_email))) then
    return;
  end if;
  insert into public.profile (user_id, full_name) values (p_user, v_ten) on conflict (user_id) do nothing;
end $$;
revoke all on function app.tao_ho_so_ten(uuid, uuid, text) from public;

create or replace function app.membership_tao_ho_so() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform app.tao_ho_so_ten(new.user_id, new.org_id, new.role);
  return null;
end $$;
revoke all on function app.membership_tao_ho_so() from public;

drop trigger if exists membership_dt2_ho_so on public.membership;
create trigger membership_dt2_ho_so after insert on public.membership for each row execute function app.membership_tao_ho_so();

-- người đã ở trong trường từ trước
do $$
declare
  m record;
begin
  for m in select user_id, org_id, role from public.membership where user_id is not null and left_at is null order by created_at loop
    perform app.tao_ho_so_ten(m.user_id, m.org_id, m.role);
  end loop;
end $$;
