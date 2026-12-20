-- BM4: cam kết hạt giống bốc thăm lúc MỞ CỔNG, lộ hạt giống sau khi CÔNG BỐ, và gói dữ liệu ẩn danh để ai cũng chạy lại được động cơ.
--
--  * Lúc học kỳ chuyển sang OPEN (mở cổng đăng ký), máy chủ sinh hạt giống bằng ĐÚNG biểu thức của `lay_hat_giong` (C1, không đổi
--    cách chọn: 31 bit ngẫu nhiên từ gen_random_uuid, admin không chọn, khoá một lần) cùng một "muối" 256 bit, và ghi
--        cam_ket = SHA-256( chữ_số_thập_phân(hạt_giống) ‖ term_id (uuid chữ thường, có gạch) ‖ muối (64 ký tự hex) ), mã UTF-8.
--    Muối cần thiết: hạt giống chỉ có 2^31 giá trị nên SHA-256(hạt_giống ‖ term_id) dò ngược được trong vài phút; khi đó ai cũng
--    biết số bốc thăm của mọi em ngay lúc cổng còn mở. Muối 256 bit làm cam kết không dò được mà vẫn ràng buộc hạt giống.
--  * `lay_hat_giong` giữ nguyên: `on conflict do nothing` nên hạt giống đã cam kết là hạt giống động cơ dùng. Học kỳ mở cổng TRƯỚC
--    migration này không có cam kết (không cam kết muộn: cam kết sau khi đã thấy nguyện vọng không chứng minh được gì).
--  * Sau khi công bố (PUBLISHED trở đi và có lần xếp đã chọn): `tu_kiem_ket_qua` trả hạt giống + muối cho bất kỳ ai có đường dẫn.
--  * Gói tự kiểm (`goi_tu_kiem`): đầu vào động cơ đã ẩn danh (mã học sinh -> HS00001.. giữ thứ tự, bỏ họ tên và lớp) + kết quả
--    ẩn danh + băm kết quả, ghi CÙNG câu lệnh với `ghi_lan_xep`. Chỉ thành viên trường (học sinh, cán bộ, phụ huynh đã xác minh) tải
--    được, và chỉ của lần đã chọn sau khi công bố: gói còn điểm thi, huy chương và nguyện vọng của từng em (đã ẩn danh).
-- Trả {ok, data, errors}. Bảng mới gắn trigger chỉ đọc (A6).

alter table public.term_lottery add column if not exists muoi text check (muoi is null or muoi ~ '^[0-9a-f]{64}$');
alter table public.term_lottery add column if not exists cam_ket text check (cam_ket is null or cam_ket ~ '^[0-9a-f]{64}$');
alter table public.term_lottery add column if not exists cam_ket_luc timestamptz;

-- ------------------------------------------------------------------ cam kết lúc mở cổng
create or replace function app.bam_cam_ket(p_seed integer, p_term uuid, p_muoi text) returns text
language sql immutable set search_path = ''
as $$
  select encode(sha256(convert_to(p_seed::text || p_term::text || p_muoi, 'UTF8')), 'hex')
$$;
revoke all on function app.bam_cam_ket(integer, uuid, text) from public, anonymous;
grant execute on function app.bam_cam_ket(integer, uuid, text) to authenticated, service_role;

create or replace function app.cam_ket_hat_giong() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_muoi text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);
begin
  if new.phase = 'OPEN' and old.phase is distinct from 'OPEN'
     and not exists (select 1 from public.term_lottery l where l.term_id = new.id) then
    -- ĐÚNG biểu thức của lay_hat_giong (C1): 31 bit ngẫu nhiên từ gen_random_uuid. Không đổi cách chọn hạt giống.
    insert into public.term_lottery (term_id, org_id, seed, muoi, cam_ket, cam_ket_luc)
    select x.term_id, x.org_id, x.seed, v_muoi, app.bam_cam_ket(x.seed, x.term_id, v_muoi), now()
    from (select new.id as term_id, new.org_id as org_id,
                 (('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint & 2147483647)::integer as seed) x
    on conflict (term_id) do nothing;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    select new.org_id, app.uid(), 'cam_ket_hat_giong', 'term', new.id, jsonb_build_object('cam_ket', l.cam_ket)
    from public.term_lottery l where l.term_id = new.id and l.cam_ket is not null;
  end if;
  return null;
end $$;
revoke all on function app.cam_ket_hat_giong() from public, anonymous;

drop trigger if exists term_cam_ket_hat_giong on public.term;
create trigger term_cam_ket_hat_giong after update of phase on public.term
  for each row execute function app.cam_ket_hat_giong();

-- Hạt giống giờ có từ lúc mở cổng, nên KHÔNG ai (kể cả quản trị trường) đọc được nó khi cổng còn mở: chính sách HẠN CHẾ cộng thêm
-- (AND với chính sách cho phép hiện có, không thay nó). Động cơ đọc hạt giống qua lay_hat_giong (service_role), không qua RLS.
drop policy if exists term_lottery_sau_dong_cong on public.term_lottery;
create policy term_lottery_sau_dong_cong on public.term_lottery as restrictive for select to authenticated
  using (exists (select 1 from public.term t where t.id = term_id and t.phase not in ('SETUP', 'PRECHECK', 'OPEN')));

-- Hạt giống, muối và cam kết không bao giờ đổi sau khi ghi (kể cả bằng service_role): đổi là làm cam kết vô nghĩa.
-- Xoá cả dòng vẫn được (xoá học kỳ thì dòng đi theo).
create or replace function app.khoa_term_lottery() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.seed is distinct from old.seed or new.muoi is distinct from old.muoi or new.cam_ket is distinct from old.cam_ket
     or new.cam_ket_luc is distinct from old.cam_ket_luc or new.term_id is distinct from old.term_id then
    raise exception 'hat_giong_da_khoa' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.khoa_term_lottery() from public, anonymous;
drop trigger if exists term_lottery_khoa on public.term_lottery;
create trigger term_lottery_khoa before update on public.term_lottery
  for each row execute function app.khoa_term_lottery();

-- ------------------------------------------------------------------ gói tự kiểm
create table if not exists public.goi_tu_kiem (
  run_id      uuid primary key references public.allocation_run (id) on delete cascade,
  term_id     uuid not null references public.term (id) on delete cascade,
  org_id      uuid not null references public.organization (id) on delete cascade,
  du_lieu     jsonb not null check (jsonb_typeof(du_lieu) = 'object'),
  ket_qua     jsonb not null check (jsonb_typeof(ket_qua) = 'array'),
  bam_ket_qua text not null check (bam_ket_qua ~ '^[0-9a-f]{64}$'),
  created_at  timestamptz not null default now()
);
create index if not exists goi_tu_kiem_term_idx on public.goi_tu_kiem (term_id);
alter table public.goi_tu_kiem enable row level security;
-- Không policy nào: chỉ đọc qua tai_goi_tu_kiem (kiểm thành viên + đã công bố), chỉ ghi qua ghi_goi_tu_kiem (service_role).
select app.gan_chan_chi_doc('public.goi_tu_kiem');

create or replace function public.ghi_goi_tu_kiem(p_run uuid, p_goi jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  r public.allocation_run;
begin
  -- Không có lần xếp (ghi_lan_xep từ chối) hay không có gói: không làm gì.
  if p_run is null or p_goi is null or p_goi = 'null'::jsonb then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
  end if;
  select * into r from public.allocation_run where id = p_run;
  -- Gói sai dạng: NÉM lỗi để cả câu lệnh (cùng ghi_lan_xep) bị huỷ, không để lại lần xếp thiếu gói.
  if r.id is null or jsonb_typeof(p_goi) <> 'object'
     or jsonb_typeof(p_goi -> 'du_lieu') is distinct from 'object' or jsonb_typeof(p_goi -> 'ket_qua') is distinct from 'array'
     or coalesce(p_goi ->> 'bam_ket_qua', '') !~ '^[0-9a-f]{64}$' or pg_column_size(p_goi) > 8 * 1024 * 1024 then
    raise exception 'goi_tu_kiem_sai' using errcode = '22023';
  end if;
  insert into public.goi_tu_kiem (run_id, term_id, org_id, du_lieu, ket_qua, bam_ket_qua)
  values (r.id, r.term_id, r.org_id, p_goi -> 'du_lieu', p_goi -> 'ket_qua', p_goi ->> 'bam_ket_qua')
  on conflict (run_id) do nothing;
  -- Chỉ giữ gói của lần đã chọn và 5 lần xếp thử mới nhất của học kỳ (mỗi gói tới 8 MB, tối đa 20 lần xếp mỗi giờ).
  delete from public.goi_tu_kiem g
   where g.term_id = r.term_id
     and not exists (select 1 from public.allocation_run x where x.id = g.run_id and x.chosen_at is not null)
     and g.run_id not in (select x.id from public.allocation_run x join public.goi_tu_kiem y on y.run_id = x.id
                          where x.term_id = r.term_id order by x.created_at desc limit 5);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', r.id));
end $$;
revoke all on function public.ghi_goi_tu_kiem(uuid, jsonb) from public, anonymous, authenticated;
grant execute on function public.ghi_goi_tu_kiem(uuid, jsonb) to service_role;

-- ------------------------------------------------------------------ đọc công khai
-- Ai có đường dẫn (kể cả chưa đăng nhập): tên trường/học kỳ, cam kết và lúc cam kết; sau khi công bố thêm hạt giống, muối, băm kết quả.
create or replace function public.tu_kiem_ket_qua(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
  l public.term_lottery;
  v_run uuid;
  v_lo boolean;
  g public.goi_tu_kiem;
begin
  select * into t from public.term where id = p_term;
  if t.id is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  select * into l from public.term_lottery where term_id = p_term;
  select r.id into v_run from public.allocation_run r where r.term_id = p_term and r.chosen_at is not null;
  v_lo := v_run is not null and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED');
  if v_lo then select * into g from public.goi_tu_kiem where run_id = v_run; end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'truong', (select o.name from public.organization o where o.id = t.org_id),
    'hoc_ky', t.name,
    'giai_doan', t.phase,
    'cam_ket', l.cam_ket,
    'cam_ket_luc', l.cam_ket_luc,
    'da_cong_bo', v_lo,
    'hat_giong', case when v_lo then l.seed end,
    'muoi', case when v_lo then l.muoi end,
    'bam_ket_qua', case when v_lo then g.bam_ket_qua end,
    'co_goi', v_lo and g.run_id is not null));
end $$;
revoke all on function public.tu_kiem_ket_qua(uuid) from public;
grant execute on function public.tu_kiem_ket_qua(uuid) to anonymous, authenticated, service_role;

-- Thành viên trường (thành viên đang hoạt động, hoặc phụ huynh đã xác minh) tải gói của lần đã chọn sau khi công bố.
create or replace function public.tai_goi_tu_kiem(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
  l public.term_lottery;
  g public.goi_tu_kiem;
  v_uid uuid := app.uid();
  khong jsonb := jsonb_build_object('ok', false, 'data', null,
    'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  select * into t from public.term where id = p_term;
  -- Không có học kỳ và không phải thành viên trả CÙNG một lỗi: không dò được học kỳ của trường khác.
  if t.id is null
     or not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = v_uid and m.status = 'active')
             or exists (select 1 from public.guardian_link gl
                        where gl.org_id = t.org_id and gl.parent_user_id = v_uid and gl.verified_at is not null)) then
    return khong;
  end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED') then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'chua_cong_bo', 'params', '{}'::jsonb)));
  end if;
  select g2.* into g from public.goi_tu_kiem g2 join public.allocation_run r on r.id = g2.run_id
   where r.term_id = p_term and r.chosen_at is not null;
  if g.run_id is null then return khong; end if;
  select * into l from public.term_lottery where term_id = p_term;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'phien_ban', 1,
    'term_id', p_term,
    'cam_ket', l.cam_ket,
    'hat_giong', l.seed,
    'muoi', l.muoi,
    'du_lieu', g.du_lieu,
    'ket_qua', g.ket_qua,
    'bam_ket_qua', g.bam_ket_qua));
end $$;
revoke all on function public.tai_goi_tu_kiem(uuid) from public, anonymous;
grant execute on function public.tai_goi_tu_kiem(uuid) to authenticated, service_role;
