-- SUA-BS2 (web): hai sửa cho vòng 2 (BS2). Chỉ CREATE OR REPLACE thân hàm: không đổi bảng, cột, quyền, chữ ký.
-- Chạy SAU 20261215110000_bs2_vong_2.sql và 20261220103000_bm2_vi_tu_cung_truong.sql; TRƯỚC 20261221090000_t15_doi_clb.sql
-- (PR #131 viết lại cùng các hàm này: nhánh đó cần gộp main sau PR này và giữ hai sửa dưới đây).
--
--  V1  Danh sách vòng 2 CŨ của em không còn đủ điều kiện (ví dụ: nộp danh sách rồi nhận lời mời danh sách chờ C6) không vào động cơ.
--      Trước: vong2_dau_vao trả MỌI dòng round2_preference của học kỳ; động cơ xếp em đó vào chỗ trống, rồi chonDongGhi bỏ dòng của
--      em (không đủ điều kiện) nên chỗ bị bỏ phí và em xếp sau (vẫn đủ điều kiện) không có chỗ. Nay vong2_dau_vao và phần danh sách
--      của app.dau_van_tay_vong2 chỉ lấy danh sách của (em, buổi) nằm trong app.vong2_du_dieu_kien(term).
--      Dữ liệu round2_preference KHÔNG bị xoá (chỉ-đọc theo ý nghĩa: em vẫn thấy danh sách đã nộp).
--  V2  Thứ tự khoá của cong_bo_vong_2 khớp thứ tự chung của SUA-F3:
--      [khoá tư vấn dọn lời mời của học kỳ] -> term -> round2_window -> membership (theo id) -> CLB (theo id) -> kiểm lại dấu vân tay.
--      Trước: khoá term rồi CLB, không khoá tư vấn. tra_loi_loi_moi giữ khoá tư vấn + membership + CLB rồi cần khoá KEY SHARE trên
--      term (khoá ngoại khi ghi placement_change) trong khi cong_bo_vong_2 giữ term FOR UPDATE và đợi CLB -> bế tắc 40P01.
--      Khoá membership của các em được xếp (FOR NO KEY UPDATE, như tra_cho / tra_loi_loi_moi) nên không ai đổi chỗ của em giữa lúc
--      kiểm dấu vân tay và lúc ghi chỗ vòng 2.
-- Test: tests/test_sua_bs2_vong2.py, web/tests/vong2_dau_vao.test.ts.

-- ================================================================== V1
create or replace function app.dau_van_tay_vong2(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select coalesce(w.base_run_id::text, '') from public.round2_window w where w.term_id = p_term),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id)::text as x from app.vong2_du_dieu_kien(p_term) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x
         from public.round2_preference p
         join app.vong2_du_dieu_kien(p_term) e on e.membership_id = p.membership_id and e.day_id = p.day_id
        where p.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai)::text as x from app.vong2_chi_tieu(p_term) c) k)
  ), 'UTF8')), 'hex')
$$;

create or replace function public.vong2_dau_vao(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_vong2(p_term, p_user);
  w public.round2_window;
  v_seed integer;
begin
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  if v_seed is null then return app.loi_c6('hat_giong_da_khoa'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'seed', v_seed, 'base_run_id', w.base_run_id, 'dau_van_tay', app.dau_van_tay_vong2(p_term),
    'chi_tieu', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'con_lai', c.con_lai) order by c.club_id), '[]'::jsonb)
                   from app.vong2_chi_tieu(p_term) c),
    'du_dieu_kien', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', e.membership_id, 'day_id', e.day_id)
                                               order by e.membership_id, e.day_id), '[]'::jsonb)
                       from app.vong2_du_dieu_kien(p_term) e),
    -- V1: chỉ danh sách của (em, buổi) còn đủ điều kiện; danh sách cũ của em đã có chỗ (vd. nhận lời mời C6) không giành chỗ trống
    'nguyen_vong', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', p.membership_id, 'day_id', p.day_id,
                                                                 'club_id', p.club_id, 'rank', p.rank)
                                              order by p.membership_id, p.day_id, p.rank), '[]'::jsonb)
                      from public.round2_preference p
                      join app.vong2_du_dieu_kien(p_term) e on e.membership_id = p.membership_id and e.day_id = p.day_id
                     where p.term_id = p_term),
    'so_boc_tham', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', k.membership_id, 'lottery_no', k.lottery_no)
                                              order by k.membership_id), '[]'::jsonb)
                      from (select membership_id, max(lottery_no) as lottery_no from public.allocation_result
                             where run_id = w.base_run_id group by membership_id) k)));
end $$;

-- ================================================================== V2
create or replace function public.cong_bo_vong_2(p_run uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  w public.round2_window;
  t public.term;
  v_loi jsonb;
  v_n integer;
  v_dat integer;
begin
  select * into r from public.allocation_run where id = p_run and vong = 2;
  if r.id is null then
    return app.loi_c6(case when v_uid is null then 'khong_dang_nhap' else 'khong_du_quyen' end);
  end if;
  -- V2: cùng khoá tư vấn với app.het_han_loi_moi (mọi hành động chỗ ngồi của học kỳ lấy nó TRƯỚC khi khoá gì khác)
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('het_han_loi_moi:' || r.term_id::text, 0));
  v_loi := app.kiem_tra_vong2(r.term_id, v_uid);    -- khoá term, kiểm quyền admin + giai đoạn + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  if w.run_id is distinct from r.id then return app.loi_c6('khong_phai_lan_moi_nhat'); end if;
  -- V2: khoá học sinh sẽ nhận chỗ (theo id, như tra_cho / tra_loi_loi_moi), rồi các CLB sẽ nhận người (theo id, cùng khoá hàng club
  -- với C6 moi_cho_trong), rồi mới kiểm lại đầu vào và sức chứa
  perform 1 from public.membership m
   where m.id in (select k.membership_id from public.allocation_result k where k.run_id = r.id and k.club_id is not null)
   order by m.id for no key update;
  perform 1 from public.club c where c.id in (select k.club_id from public.allocation_result k where k.run_id = r.id and k.club_id is not null)
    order by c.id for update;
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_vong2(r.term_id) then
    return app.loi_c6('du_lieu_da_doi');
  end if;
  if exists (select 1 from (select club_id, count(*) n from public.allocation_result where run_id = r.id and club_id is not null group by club_id) g
               left join app.vong2_chi_tieu(r.term_id) c on c.club_id = g.club_id
              where c.club_id is null or g.n > c.con_lai) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  select r.term_id, k.membership_id, k.day_id, k.club_id, k.rank, 'vong_2'
    from public.allocation_result k where k.run_id = r.id and k.club_id is not null;
  get diagnostics v_dat = row_count;
  select count(*) into v_n from public.allocation_result where run_id = r.id;
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id where term_id = r.term_id;
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct m.user_id, t.org_id, 'vong_2_ket_qua',
         jsonb_build_object('term_id', t.id, 'term_name', t.name)
    from public.allocation_result k join public.membership m on m.id = k.membership_id and m.user_id is not null
   where k.run_id = r.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'cong_bo_vong_2', 'term', r.term_id, null,
          jsonb_build_object('run_id', r.id, 'so_dong', v_n, 'da_xep', v_dat, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', r.id, 'da_xep', v_dat, 'so_dong', v_n));
end $$;
