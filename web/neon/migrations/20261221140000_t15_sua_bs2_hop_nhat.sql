-- T1-5 + SUA-BS2: gộp lại hai sửa của SUA-BS2 vào các hàm vòng 2 mà T1-5 viết lại theo phạm vi.
-- Chạy SAU 20261221090000_t15_doi_clb.sql (và nf1–nf3, lt4 sửa sau gộp: không đụng các hàm này). Chỉ CREATE OR REPLACE thân hàm: không đổi bảng,
-- cột, quyền, chữ ký.
--
-- Vì sao: 20261221070000_sua_bs2_vong2_ds_du_dieu_kien.sql sửa app.dau_van_tay_vong2, public.vong2_dau_vao và public.cong_bo_vong_2;
-- 20261221090000_t15_doi_clb.sql chạy sau và viết lại ba hàm đó từ bản BS2 gốc (thêm p_pham_vi), nên hai sửa bị mất trên main
-- (tests/test_sua_bs2_vong2.py đỏ). Migration này giữ nguyên hành vi T1-5 (lọc theo pham_vi, rẽ nhánh doi_clb) và thêm lại:
--  V1  Danh sách vòng 2 của (em, buổi) KHÔNG còn đủ điều kiện không vào động cơ và không vào dấu vân tay:
--      chua_co_cho lọc theo app.vong2_du_dieu_kien(term); doi_clb (cùng lỗi) lọc theo app.vong2_du_dieu_kien_doi(term, cho_vang).
--      Dữ liệu round2_preference KHÔNG bị xoá.
--  V2  Thứ tự khoá khi công bố khớp SUA-F3: [khoá tư vấn dọn lời mời của học kỳ] -> term -> round2_window -> membership -> CLB.
--      cong_bo_vong_2 (chua_co_cho) lấy lại khoá tư vấn và khoá membership; app.cong_bo_doi_clb (đã khoá membership) thêm khoá tư vấn
--      trước khi khoá term, cùng lý do bế tắc 40P01 với tra_loi_loi_moi.
-- Test: tests/test_sua_bs2_vong2.py, tests/test_t15_*.py.

-- ================================================================== V1 chua_co_cho
create or replace function app.dau_van_tay_vong2(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select coalesce(w.base_run_id::text, '') from public.round2_window w where w.term_id = p_term and w.pham_vi = 'chua_co_cho'),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id)::text as x from app.vong2_du_dieu_kien(p_term) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x from public.round2_preference p
         join app.vong2_du_dieu_kien(p_term) e on e.membership_id = p.membership_id and e.day_id = p.day_id
        where p.term_id = p_term and p.pham_vi = 'chua_co_cho') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai)::text as x from app.vong2_chi_tieu(p_term) c) k)
  ), 'UTF8')), 'hex')
$$;

create or replace function public.vong2_dau_vao(p_term uuid, p_user uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb;
  w public.round2_window;
  v_seed integer;
begin
  if p_pham_vi = 'doi_clb' then return app.vong2_dau_vao_doi(p_term, p_user); end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  v_loi := app.kiem_tra_vong2(p_term, p_user);
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho';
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
    -- SUA-BS2 V1: chỉ danh sách của (em, buổi) còn đủ điều kiện
    'nguyen_vong', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', p.membership_id, 'day_id', p.day_id,
                                                                 'club_id', p.club_id, 'rank', p.rank)
                                              order by p.membership_id, p.day_id, p.rank), '[]'::jsonb)
                      from public.round2_preference p
                      join app.vong2_du_dieu_kien(p_term) e on e.membership_id = p.membership_id and e.day_id = p.day_id
                     where p.term_id = p_term and p.pham_vi = 'chua_co_cho'),
    'so_boc_tham', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', k.membership_id, 'lottery_no', k.lottery_no)
                                              order by k.membership_id), '[]'::jsonb)
                      from (select membership_id, max(lottery_no) as lottery_no from public.allocation_result
                             where run_id = w.base_run_id group by membership_id) k)));
end $$;

-- ================================================================== V1 doi_clb
create or replace function app.dau_van_tay_doi(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  with w as (select * from public.round2_window where term_id = p_term and pham_vi = 'doi_clb')
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select concat_ws(',', w.base_run_id, w.cho_vang, w.tran_roi_clb) from w),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id, e.club_id)::text as x
         from app.vong2_du_dieu_kien_doi(p_term, coalesce((select w.cho_vang from w), false)) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x from public.round2_preference p
         join app.vong2_du_dieu_kien_doi(p_term, coalesce((select w.cho_vang from w), false)) e
           on e.membership_id = p.membership_id and e.day_id = p.day_id
        where p.term_id = p_term and p.pham_vi = 'doi_clb') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai, c.dang_giu, c.co_nguoi_cho, k2.min_members)::text as x
         from app.vong2_chi_tieu_doi(p_term) c join public.club k2 on k2.id = c.club_id) k)
  ), 'UTF8')), 'hex')
$$;

create or replace function app.vong2_dau_vao_doi(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_doi_clb(p_term, p_user);
  w public.round2_window;
  v_seed integer;
begin
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb';
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  if v_seed is null then return app.loi_c6('hat_giong_da_khoa'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'pham_vi', 'doi_clb', 'seed', v_seed, 'base_run_id', w.base_run_id, 'dau_van_tay', app.dau_van_tay_doi(p_term),
    'tran_roi_clb', w.tran_roi_clb,
    'chi_tieu', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'con_lai', c.con_lai, 'loai', c.loai,
                                                              'dang_giu', c.dang_giu, 'min_members', k.min_members) order by c.club_id), '[]'::jsonb)
                   from app.vong2_chi_tieu_doi(p_term) c join public.club k on k.id = c.club_id),
    'du_dieu_kien', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', e.membership_id, 'day_id', e.day_id, 'club_id', e.club_id)
                                               order by e.membership_id, e.day_id), '[]'::jsonb)
                       from app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e),
    -- như SUA-BS2 V1: chỉ danh sách của (em, buổi) còn đủ điều kiện
    'nguyen_vong', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', p.membership_id, 'day_id', p.day_id,
                                                                 'club_id', p.club_id, 'rank', p.rank)
                                              order by p.membership_id, p.day_id, p.rank), '[]'::jsonb)
                      from public.round2_preference p
                      join app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e on e.membership_id = p.membership_id and e.day_id = p.day_id
                     where p.term_id = p_term and p.pham_vi = 'doi_clb'),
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
  if r.pham_vi = 'doi_clb' then return app.cong_bo_doi_clb(r.id); end if;
  -- SUA-BS2 V2: cùng khoá tư vấn với app.het_han_loi_moi (mọi hành động chỗ ngồi của học kỳ lấy nó TRƯỚC khi khoá gì khác)
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('het_han_loi_moi:' || r.term_id::text, 0));
  v_loi := app.kiem_tra_vong2(r.term_id, v_uid);    -- khoá term, kiểm quyền admin + giai đoạn + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id and pham_vi = 'chua_co_cho' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  if w.run_id is distinct from r.id then return app.loi_c6('khong_phai_lan_moi_nhat'); end if;
  -- SUA-BS2 V2: khoá học sinh sẽ nhận chỗ (theo id, như tra_cho / tra_loi_loi_moi), rồi các CLB sẽ nhận người (theo id, cùng khoá
  -- hàng club với C6 moi_cho_trong), rồi mới kiểm lại đầu vào và sức chứa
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
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id where term_id = r.term_id and pham_vi = 'chua_co_cho';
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

create or replace function app.cong_bo_doi_clb(p_run uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  w public.round2_window;
  t public.term;
  m record;
  v_loi jsonb;
  v_n integer;
  v_dat integer;
  v_huy integer;
  v_clb uuid;
begin
  select * into r from public.allocation_run where id = p_run and vong = 2 and pham_vi = 'doi_clb';
  if r.id is null then return app.loi_c6(case when v_uid is null then 'khong_dang_nhap' else 'khong_du_quyen' end); end if;
  -- SUA-BS2 V2: cùng khoá tư vấn với app.het_han_loi_moi (mọi hành động chỗ ngồi của học kỳ lấy nó TRƯỚC khi khoá gì khác)
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('het_han_loi_moi:' || r.term_id::text, 0));
  v_loi := app.kiem_tra_doi_clb(r.term_id, v_uid);         -- khoá term, kiểm quyền admin + MONITORING + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id and pham_vi = 'doi_clb' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  if w.run_id is distinct from r.id then return app.loi_c6('khong_phai_lan_moi_nhat'); end if;
  select * into m from app.co_hoi_2_moc(r.term_id);
  if m.khao_sat_mo is null or now() >= m.khao_sat_mo then
    return app.loi_c6('vong_2_ngoai_cua_so', jsonb_build_object('mo', m.mo, 'dong', m.khao_sat_mo));
  end if;
  -- khoá: membership người đổi, rồi mọi CLB liên quan (mới, cũ, CLB có lời mời mở của họ) theo id
  perform 1 from public.membership mb
   where mb.id in (select k.membership_id from public.allocation_result k where k.run_id = r.id and k.club_id is not null)
   order by mb.id for no key update;
  create temporary table if not exists pg_temp.t15_doi (membership_id uuid, day_id uuid, club_moi uuid, rank integer, club_cu uuid) on commit drop;
  truncate pg_temp.t15_doi;
  insert into pg_temp.t15_doi
  select k.membership_id, k.day_id, k.club_id, k.rank, h.club_id
    from public.allocation_result k
    left join app.cho_hien_tai(r.term_id) h on h.membership_id = k.membership_id and h.day_id = k.day_id
   where k.run_id = r.id and k.club_id is not null;
  perform 1 from public.club c
   where c.id in (select club_moi from pg_temp.t15_doi union select club_cu from pg_temp.t15_doi
                  union select o.club_id from public.seat_offer o
                         where o.term_id = r.term_id and o.trang_thai = 'cho' and o.membership_id in (select membership_id from pg_temp.t15_doi))
   order by c.id for update;
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_doi(r.term_id) then
    return app.loi_c6('du_lieu_da_doi');
  end if;
  if exists (select 1 from (select club_moi, count(*) n from pg_temp.t15_doi group by club_moi) g
               left join app.vong2_chi_tieu_doi(r.term_id) c on c.club_id = g.club_moi
              where c.club_id is null or (c.loai <> 'FREE' and g.n > coalesce(c.con_lai, 0))) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  select r.term_id, d.membership_id, d.day_id, d.club_moi, d.rank, 'co_hoi_2' from pg_temp.t15_doi d order by d.membership_id, d.day_id;
  get diagnostics v_dat = row_count;
  -- người đổi rời mọi danh sách chờ của học kỳ: huỷ lời mời đang mở (người đổi không còn là ứng viên C6, xem app.c6_ung_vien)
  create temporary table if not exists pg_temp.t15_huy (club_id uuid) on commit drop;
  truncate pg_temp.t15_huy;
  with x as (
    update public.seat_offer o set trang_thai = 'huy', tra_loi_luc = clock_timestamp()
     where o.term_id = r.term_id and o.trang_thai = 'cho' and o.membership_id in (select membership_id from pg_temp.t15_doi)
    returning o.id, o.club_id, o.membership_id)
  insert into pg_temp.t15_huy select x.club_id from x;
  get diagnostics v_huy = row_count;
  -- chỗ vừa trống (CLB cũ, CLB có lời mời vừa huỷ) mời ngay người chờ kế tiếp, cùng giao dịch, theo thứ tự id
  for v_clb in
    select x.club_id from (select club_cu as club_id from pg_temp.t15_doi where club_cu is not null union select club_id from pg_temp.t15_huy) x
     order by 1
  loop
    perform app.moi_cho_trong(v_clb);
  end loop;
  select count(*) into v_n from public.allocation_result where run_id = r.id;
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id
   where term_id = r.term_id and pham_vi = 'doi_clb';
  -- học sinh đã xin: kết quả (đổi hay ở lại)
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct on (mb.user_id) mb.user_id, t.org_id, 'co_hoi_2_ket_qua',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'da_doi', d.club_moi is not null, 'club_name', c.name)
    from public.round2_preference p
    join public.membership mb on mb.id = p.membership_id and mb.user_id is not null
    left join pg_temp.t15_doi d on d.membership_id = p.membership_id and d.day_id = p.day_id
    left join public.club c on c.id = d.club_moi
   where p.term_id = r.term_id and p.pham_vi = 'doi_clb'
   order by mb.user_id, (d.club_moi is null);
  -- giáo viên CLB cũ và CLB mới: số em rời / đến
  insert into public.notification (user_id, org_id, kind, payload)
  select s.user_id, t.org_id, 'co_hoi_2_roi_clb', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'so_em', g.n)
    from (select club_cu, count(*) n from pg_temp.t15_doi where club_cu is not null group by club_cu) g
    join public.club c on c.id = g.club_cu
    join public.club_staff s on s.club_id = g.club_cu;
  insert into public.notification (user_id, org_id, kind, payload)
  select s.user_id, t.org_id, 'co_hoi_2_vao_clb', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'so_em', g.n)
    from (select club_moi, count(*) n from pg_temp.t15_doi group by club_moi) g
    join public.club c on c.id = g.club_moi
    join public.club_staff s on s.club_id = g.club_moi;
  -- phụ huynh đã liên kết (D5): con đổi sang CLB mới
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct gl.parent_user_id, t.org_id, 'co_hoi_2_con', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name)
    from pg_temp.t15_doi d
    join public.membership mb on mb.id = d.membership_id
    join public.guardian_link gl on gl.student_user_id = mb.user_id and gl.org_id = t.org_id and gl.verified_at is not null
    join public.club c on c.id = d.club_moi;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'cong_bo_vong_2', 'term', r.term_id, null,
          jsonb_build_object('pham_vi', 'doi_clb', 'run_id', r.id, 'so_dong', v_n, 'da_xep', v_dat, 'huy_loi_moi', v_huy, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('run_id', r.id, 'da_xep', v_dat, 'so_dong', v_n, 'huy_loi_moi', v_huy));
end $$;
