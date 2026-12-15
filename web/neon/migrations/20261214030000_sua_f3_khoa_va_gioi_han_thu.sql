-- SUA-F3: hai sửa sau F1/F2 (Truong duyệt 14/12/2026). Chỉ CREATE OR REPLACE thân hàm: không đổi bảng, cột, quyền, chữ ký.
--  K1  Bốn hành động của học sinh (tra_loi_loi_moi: nhận / từ chối lời mời; tra_cho: trả chỗ; tra_cho_do_vang: trả chỗ do vắng)
--      gọi app.het_han_loi_moi TRƯỚC, rồi mới khoá membership và CLB. Trước: khoá rồi mới dọn, nên em A giữ CLB X đợi dòng
--      lời mời hết hạn, em B giữ CLB Y đợi X, A dọn xong lại cần Y -> bế tắc 40P01. het_han_loi_moi tự tuần tự hoá theo học kỳ
--      (khoá tư vấn, giữ tới hết giao dịch: các hành động chỗ ngồi của cùng một học kỳ chạy lần lượt) và khoá CLB theo id
--      trước khi đổi seat_offer. quet_loi_moi (cron) duyệt học kỳ theo id.
--      Thứ tự khoá chung bây giờ: [khoá tư vấn dọn lời mời của học kỳ] -> membership -> CLB (theo id) -> seat_offer.
--  K2  Giới hạn thử mã (tham_gia, lien_ket_phu_huynh): đếm theo khối 10 phút, kiểm cộng một giờ qua.
-- Test: tests/test_sua_f3_khoa_va_thu.py.

-- ================================================================== K1
-- het_han_loi_moi: một lần dọn mỗi học kỳ tại một thời điểm (khoá tư vấn theo học kỳ, giữ tới hết giao dịch), rồi khoá các
-- CLB có lời mời sắp hết hạn theo id, rồi mới đổi seat_offer (đúng thứ tự chung CLB -> seat_offer; trigger hạ sức chứa cũng
-- đi CLB -> seat_offer). Mọi nơi gọi hàm này đều gọi khi CHƯA giữ khoá membership / CLB nào.
create or replace function app.het_han_loi_moi(p_term uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_truoc uuid;
  v_n integer := 0;
  v_luc timestamptz;
begin
  if app.chi_doc_dang_bat() then return 0; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('het_han_loi_moi:' || p_term::text, 0));
  v_luc := clock_timestamp();
  perform 1 from public.club c
   where c.id in (select o.club_id from public.seat_offer o
                   where o.term_id = p_term and o.trang_thai = 'cho' and o.het_luc <= v_luc)
   order by c.id for update;
  for r in
    with x as (
      update public.seat_offer set trang_thai = 'het_han', tra_loi_luc = clock_timestamp()
       where term_id = p_term and trang_thai = 'cho' and het_luc <= v_luc
      returning club_id, membership_id, day_id)
    select club_id, membership_id, day_id from x order by club_id, membership_id
  loop
    if v_truoc is distinct from r.club_id then
      v_n := v_n + 1;
      v_truoc := r.club_id;
      perform app.moi_cho_trong(r.club_id);
    end if;
    perform app.moi_lai_cho_ngay(p_term, r.membership_id, r.day_id);
  end loop;
  return v_n;
end $$;

-- quet_loi_moi (cron): duyệt học kỳ theo id, vì het_han_loi_moi giữ khoá tư vấn của từng học kỳ tới hết giao dịch
-- (hai lần quét chồng nhau lấy khoá cùng thứ tự, không bế tắc).
create or replace function public.quet_loi_moi() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_term uuid;
  v_n integer := 0;
begin
  for v_term in select id from public.term where phase in ('PUBLISHED', 'APPEAL', 'MONITORING') order by id loop
    v_n := v_n + app.het_han_loi_moi(v_term);
  end loop;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('clb_het_han', v_n));
end $$;

-- tra_loi_loi_moi: như F1 (B3, B5, I9, B6) nhưng dọn lời mời hết hạn trước khi khoá (K1).
create or replace function public.tra_loi_loi_moi(p_offer uuid, p_nhan boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  o public.seat_offer;
  c public.club;
  v_cu uuid;
  v_phase text;
  v_giu integer;
  v_khac integer;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  select * into o from public.seat_offer where id = p_offer;
  if o.id is null or p_nhan is null
     or not exists (select 1 from public.membership m where m.id = o.membership_id and m.user_id = v_uid
                                                          and m.role = 'student' and m.status = 'active') then
    return app.loi_c6('khong_du_quyen');
  end if;
  perform app.het_han_loi_moi(o.term_id);                    -- K1: dọn TRƯỚC, khi chưa giữ khoá nào
  perform 1 from public.membership m where m.id = o.membership_id for no key update;
  select h.club_id into v_cu from app.cho_hien_tai(o.term_id) h where h.membership_id = o.membership_id and h.day_id = o.day_id;
  perform app.khoa_clb_cho(o.term_id, o.membership_id, o.day_id, array[o.club_id, v_cu]);
  select * into o from public.seat_offer where id = p_offer for update;
  select phase into v_phase from public.term where id = o.term_id;
  if o.trang_thai <> 'cho' or v_phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then
    return app.loi_c6('loi_moi_da_dong', jsonb_build_object('trang_thai', o.trang_thai));
  end if;
  if o.het_luc <= clock_timestamp() then
    update public.seat_offer set trang_thai = 'het_han', tra_loi_luc = clock_timestamp() where id = o.id;
    perform app.moi_cho_trong(o.club_id);
    perform app.moi_lai_cho_ngay(o.term_id, o.membership_id, o.day_id);
    return app.loi_c6('loi_moi_da_dong', jsonb_build_object('trang_thai', 'het_han'));
  end if;
  if p_nhan then
    select * into c from public.club where id = o.club_id for update;
    if c.capacity is not null and c.type <> 'FREE' then
      select count(*) into v_giu from app.cho_hien_tai(o.term_id) h where h.club_id = o.club_id;
      select count(*) into v_khac from public.seat_offer x where x.club_id = o.club_id and x.trang_thai = 'cho' and x.id <> o.id;
      if v_giu + v_khac + 1 > c.capacity then
        update public.seat_offer set trang_thai = 'huy', tra_loi_luc = clock_timestamp() where id = o.id;
        insert into public.notification (user_id, org_id, kind, payload)
        select m.user_id, o.org_id, 'loi_moi_huy', jsonb_build_object('term_id', o.term_id, 'term_name', t.name, 'club_name', c.name)
          from public.membership m join public.term t on t.id = o.term_id where m.id = o.membership_id and m.user_id is not null;
        insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
        values (o.org_id, v_uid, 'loi_moi_huy', 'seat_offer', o.id, jsonb_build_object('club_id', o.club_id, 'ly_do', 'het_suc_chua'));
        perform app.moi_lai_cho_ngay(o.term_id, o.membership_id, o.day_id);
        return app.loi_c6('loi_moi_da_dong', jsonb_build_object('trang_thai', 'huy'));
      end if;
    end if;
  end if;
  update public.seat_offer set trang_thai = case when p_nhan then 'nhan' else 'tu_choi' end, tra_loi_luc = clock_timestamp()
   where id = o.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (o.org_id, v_uid, case when p_nhan then 'loi_moi_nhan' else 'loi_moi_tu_choi' end, 'seat_offer', o.id,
          jsonb_build_object('club_id', o.club_id));
  if p_nhan then
    select h.club_id into v_cu from app.cho_hien_tai(o.term_id) h where h.membership_id = o.membership_id and h.day_id = o.day_id;
    insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do, offer_id)
    values (o.term_id, o.membership_id, o.day_id, o.club_id, o.rank, 'nhan_loi_moi', o.id);
    if v_cu is not null then perform app.moi_cho_trong(v_cu); end if;
  else
    perform app.moi_cho_trong(o.club_id);
  end if;
  perform app.moi_lai_cho_ngay(o.term_id, o.membership_id, o.day_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('id', o.id, 'trang_thai', case when p_nhan then 'nhan' else 'tu_choi' end));
end $$;

-- tra_cho: như F1 (B3) nhưng dọn lời mời hết hạn trước khi khoá (K1).
create or replace function public.tra_cho(p_term uuid, p_day uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_ms uuid;
  v_dang boolean;
  v_clb uuid;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  select * into t from public.term where id = p_term;
  if t.id is null then return app.loi_c6('khong_du_quyen'); end if;
  if not exists (select 1 from public.membership m
                  where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active') then
    return app.loi_c6('khong_du_quyen');
  end if;
  -- K1: dọn TRƯỚC, khi chưa giữ khoá nào; học kỳ ngoài giai đoạn chỗ ngồi thì không dọn (như F1: F1 kiểm giai đoạn trước khi dọn).
  if t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING') then perform app.het_han_loi_moi(p_term); end if;
  select m.id into v_ms from public.membership m
   where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active'
   for no key update;
  if v_ms is null then return app.loi_c6('khong_du_quyen'); end if;
  select true, h.club_id into v_dang, v_clb from app.cho_hien_tai(p_term) h where h.membership_id = v_ms and h.day_id = p_day;
  if v_dang is null then return app.loi_c6('khong_du_quyen'); end if;
  select phase into t.phase from public.term where id = p_term;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_c6('sai_giai_doan_cho'); end if;
  if v_clb is null then return app.loi_c6('khong_co_cho_de_tra'); end if;
  perform app.khoa_clb_cho(p_term, v_ms, p_day, array[v_clb]);
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  values (p_term, v_ms, p_day, null, null, 'tra_cho');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (t.org_id, v_uid, 'tra_cho', 'club', v_clb, jsonb_build_object('membership_id', v_ms));
  perform app.moi_cho_trong(v_clb);
  perform app.moi_lai_cho_ngay(p_term, v_ms, p_day);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('club_id', v_clb));
end $$;

-- tra_cho_do_vang (D6): như F1 (B4) nhưng dọn lời mời hết hạn trước khi khoá (K1).
create or replace function public.tra_cho_do_vang(p_club uuid, p_ms uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_vang integer;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  perform app.het_han_loi_moi(t.id);                          -- K1: dọn TRƯỚC, khi chưa giữ khoá nào
  perform 1 from public.membership m where m.id = p_ms for no key update;
  select phase into t.phase from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if not exists (select 1 from app.cho_hien_tai(t.id) h where h.membership_id = p_ms and h.club_id = p_club) then
    return app.loi_d6('khong_con_trong_clb');
  end if;
  v_vang := app.vang_gan_day(p_club, p_ms);
  if v_vang < 2 then return app.loi_d6('chua_du_vang', jsonb_build_object('vang', v_vang)); end if;
  perform app.khoa_clb_cho(t.id, p_ms, c.day_id, array[p_club]);
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  values (t.id, p_ms, c.day_id, null, null, 'vang');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (t.org_id, v_uid, 'tra_cho_do_vang', 'club', p_club, jsonb_build_object('membership_id', p_ms, 'vang_gan_day', v_vang));
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, t.org_id, 'tra_cho_vang', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name)
    from public.membership m where m.id = p_ms and m.user_id is not null;
  perform app.moi_cho_trong(p_club);
  perform app.moi_lai_cho_ngay(t.id, p_ms, c.day_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('vang_gan_day', v_vang));
end $$;

-- ================================================================== K2: giới hạn thử mã theo 60 phút trượt
-- Đếm thất bại theo khối 10 phút (window_start = đầu khối). Kiểm: cộng mọi khối có đầu khối >= đầu khối hiện tại - 60 phút
-- (khối hiện tại + 6 khối trước), tức phủ trọn 60 phút vừa qua: không ai được quá 5 lần sai trong BẤT KỲ 60 phút nào.
-- Đổi lại có thể bị khoá lâu hơn một chút (tối đa ~70 phút sau lần sai đầu). Trước: chỉ đếm giờ đồng hồ hiện tại, nên sai
-- 4 lần lúc 9:58 và 4 lần lúc 10:01 vẫn lọt. Dòng cũ (đầu giờ) cũng là đầu khối 10 phút nên vẫn được cộng.
-- app.cua_so_gio() giữ nguyên (không còn hàm nào gọi) vì migration này chỉ thay thân hàm.
create or replace function app.bi_khoa_thu(p_uid uuid, p_kind text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(t.fails) from public.lan_thu_that_bai t
                    where t.user_id = p_uid and t.kind = p_kind
                      and t.window_start >= to_timestamp(floor(extract(epoch from now()) / 600) * 600) - interval '60 minutes'), 0) >= 5
$$;

create or replace function app.ghi_that_bai_thu(p_uid uuid, p_kind text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_uid is null or app.chi_doc_dang_bat() then return; end if;
  delete from public.lan_thu_that_bai where user_id = p_uid and window_start < now() - interval '1 day';
  insert into public.lan_thu_that_bai as t (user_id, kind, window_start, fails)
  values (p_uid, p_kind, to_timestamp(floor(extract(epoch from now()) / 600) * 600), 1)
  on conflict (user_id, kind, window_start) do update set fails = t.fails + 1;
end $$;
