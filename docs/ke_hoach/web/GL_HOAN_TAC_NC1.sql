-- Hoàn tác migration NC1 (ngày nghỉ chung): trả 8 hàm về định nghĩa trước, bỏ 6 hàm và 1 bảng mới.
-- Chỉ chạy khi Truong duyệt. Bỏ bảng term_ngay_nghi sẽ mất các ngày nghỉ đã nhập.
CREATE OR REPLACE FUNCTION app.chan_buoi_nghi()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform 1 from public.club where id = new.club_id for share;
  if exists (select 1 from public.club_buoi_nghi n where n.club_id = new.club_id and n.ngay = new.ngay) then
    raise exception using errcode = 'P0001', message = 'buoi_da_nghi';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.bao_nghi_buoi(p_club uuid, p_ngay date, p_ly_do text, p_tieu_de text, p_noi_dung text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
  v_tin jsonb;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  perform 1 from public.club where id = p_club for no key update;     -- tuần tự hoá bấm hai lần và điểm danh cùng lúc
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay not between v_hom_nay and v_hom_nay + 120 then return app.loi_d6('ngay_buoi_sai'); end if;
  if char_length(v_ly_do) > 200 then return app.loi_d6('du_lieu_sai'); end if;
  if exists (select 1 from public.club_buoi_nghi n where n.club_id = p_club and n.ngay = p_ngay) then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('ngay', p_ngay, 'da_gui', false, 'so_nhan', 0));
  end if;
  if exists (select 1 from public.attendance_session s where s.club_id = p_club and s.ngay = p_ngay) then
    return app.loi_d6('buoi_da_diem_danh');
  end if;
  begin
    insert into public.club_buoi_nghi (term_id, club_id, ngay, ly_do, created_by) values (t.id, p_club, p_ngay, v_ly_do, v_uid);
    v_tin := public.dang_thong_bao_clb(p_club, p_tieu_de, p_noi_dung);
    if not (v_tin ->> 'ok')::boolean then raise exception using errcode = 'BN001'; end if;
  exception when sqlstate 'BN001' then return v_tin;                  -- tin bị từ chối: không đổi gì
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'bao_nghi_buoi', 'club', p_club, jsonb_build_object('ngay', p_ngay));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('ngay', p_ngay, 'da_gui', true, 'so_nhan', (v_tin -> 'data' ->> 'so_nhan')::integer));
end $function$
;

CREATE OR REPLACE FUNCTION public.mo_lai_buoi(p_club uuid, p_ngay date, p_tieu_de text, p_noi_dung text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_tin jsonb;
  v_gui boolean;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  perform 1 from public.club where id = p_club for no key update;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay not between v_hom_nay - 120 and v_hom_nay + 120 then return app.loi_d6('ngay_buoi_sai'); end if;
  if not exists (select 1 from public.club_buoi_nghi n where n.club_id = p_club and n.ngay = p_ngay) then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('ngay', p_ngay, 'da_gui', false, 'so_nhan', 0));
  end if;
  v_gui := p_ngay >= v_hom_nay;       -- buổi đã qua: chỉ gỡ dấu nghỉ để điểm danh được, không nhắn cả CLB
  begin
    delete from public.club_buoi_nghi where club_id = p_club and ngay = p_ngay;
    if v_gui then
      v_tin := public.dang_thong_bao_clb(p_club, p_tieu_de, p_noi_dung);
      if not (v_tin ->> 'ok')::boolean then raise exception using errcode = 'BN001'; end if;
    end if;
  exception when sqlstate 'BN001' then return v_tin;
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'mo_lai_buoi', 'club', p_club, jsonb_build_object('ngay', p_ngay));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('ngay', p_ngay, 'da_gui', v_gui, 'so_nhan', coalesce((v_tin -> 'data' ->> 'so_nhan')::integer, 0)));
end $function$
;

CREATE OR REPLACE FUNCTION public.bao_doi_phong(p_club uuid, p_ngay date, p_dia_diem text, p_tieu_de text, p_noi_dung text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_dd text := btrim(coalesce(p_dia_diem, ''));
  v_tin jsonb;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  perform 1 from public.club where id = p_club for no key update;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay not between v_hom_nay and v_hom_nay + 120 then return app.loi_d6('ngay_buoi_sai'); end if;
  if char_length(v_dd) not between 1 and 120 then return app.loi_d6('du_lieu_sai'); end if;
  if exists (select 1 from public.club_buoi_nghi n where n.club_id = p_club and n.ngay = p_ngay) then
    return app.loi_d6('buoi_da_nghi');
  end if;
  if exists (select 1 from public.club_session_log l where l.club_id = p_club and l.ngay = p_ngay and l.dia_diem = v_dd) then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('ngay', p_ngay, 'da_gui', false, 'so_nhan', 0));
  end if;
  begin
    insert into public.club_session_log (term_id, club_id, ngay, dia_diem, updated_by) values (t.id, p_club, p_ngay, v_dd, v_uid)
    on conflict (club_id, ngay) do update set dia_diem = excluded.dia_diem, updated_by = excluded.updated_by, updated_at = clock_timestamp();
    v_tin := public.dang_thong_bao_clb(p_club, p_tieu_de, p_noi_dung);
    if not (v_tin ->> 'ok')::boolean then raise exception using errcode = 'BN001'; end if;
  exception when sqlstate 'BN001' then return v_tin;
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'bao_doi_phong', 'club', p_club, jsonb_build_object('ngay', p_ngay, 'dia_diem', v_dd));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('ngay', p_ngay, 'da_gui', true, 'so_nhan', (v_tin -> 'data' ->> 'so_nhan')::integer));
end $function$
;

CREATE OR REPLACE FUNCTION public.lich_cua_toi(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  t public.term;
  c public.term_calendar;
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null
     or not exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = v_uid and m.status = 'active') then
    return app.loi_d2('khong_du_quyen');
  end if;
  if public.phase_rank(t.phase) < public.phase_rank('PUBLISHED') then return app.loi_d2('chua_cong_bo'); end if;
  select * into c from public.term_calendar where term_id = p_term;
  if c.term_id is null then return app.loi_d2('chua_co_lich'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name),
    'org', (select jsonb_build_object('name', o.name, 'slug', o.slug) from public.organization o where o.id = t.org_id),
    'tu', c.tu, 'den', c.den,
    'muc', coalesce((select jsonb_agg(jsonb_build_object('day_id', s.id, 'label', s.label, 'thu', dt.thu,
                                                         'bat_dau', to_char(dt.bat_dau, 'HH24:MI'), 'ket_thuc', to_char(dt.ket_thuc, 'HH24:MI'),
                                                         'club_id', cl.id, 'club_name', cl.name, 'vai', x.vai,
                                                         'nghi', coalesce((select jsonb_agg(jsonb_build_object('ngay', n.ngay, 'ly_do', n.ly_do) order by n.ngay)
                                                                             from public.club_buoi_nghi n
                                                                            where n.club_id = cl.id and n.ngay >= (now() at time zone 'Asia/Ho_Chi_Minh')::date), '[]'::jsonb))
                                      order by dt.thu, s.label, cl.name)
                       from (select k.club_id, 'hoc_sinh'::text as vai
                               from app.cho_hien_tai(p_term) k join public.membership m on m.id = k.membership_id
                              where m.user_id = v_uid and k.club_id is not null
                             union
                             select cs.club_id, 'giao_vien'
                               from public.club_staff cs join public.club cl2 on cl2.id = cs.club_id
                              where cs.user_id = v_uid and cl2.term_id = p_term) x
                       join public.club cl on cl.id = x.club_id
                       join public.session_day s on s.id = cl.day_id
                       join public.day_time dt on dt.day_id = s.id), '[]'::jsonb)));
end $function$
;

CREATE OR REPLACE FUNCTION public.nhat_ky_buoi(p_club uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c public.club;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'buoi', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', x.ngay, 'noi_dung', x.noi_dung, 'dia_diem', x.dia_diem, 'so_phut', x.so_phut)
             order by x.ngay desc)
        from (select * from public.club_session_log where club_id = p_club order by ngay desc limit 60) x), '[]'::jsonb),
    'nghi', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', n.ngay, 'ly_do', n.ly_do) order by n.ngay)
        from public.club_buoi_nghi n where n.club_id = p_club), '[]'::jsonb),
    'so_nhan', (select count(distinct m.user_id) from app.cho_hien_tai(c.term_id) h
                  join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active' and m.user_id is not null
                 where h.club_id = p_club),
    'lich', (select jsonb_build_object('tu', tc.tu, 'den', tc.den, 'thu', dt.thu, 'ket_thuc', to_char(dt.ket_thuc, 'HH24:MI'))
               from public.term_calendar tc join public.day_time dt on dt.day_id = c.day_id where tc.term_id = c.term_id)));
end $function$
;

CREATE OR REPLACE FUNCTION public.lich_hoc_ky(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if app.uid() is null or not exists (select 1 from public.term where id = p_term) or not public.term_admin(p_term) then
    return app.loi_d2('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'tu', (select tu from public.term_calendar where term_id = p_term),
    'den', (select den from public.term_calendar where term_id = p_term),
    'buoi', coalesce((select jsonb_agg(jsonb_build_object('day_id', s.id, 'label', s.label, 'weekday', s.weekday, 'thu', dt.thu,
                                                          'bat_dau', to_char(dt.bat_dau, 'HH24:MI'), 'ket_thuc', to_char(dt.ket_thuc, 'HH24:MI'))
                                       order by s.weekday nulls last, s.label)
                        from public.session_day s left join public.day_time dt on dt.day_id = s.id
                       where s.term_id = p_term), '[]'::jsonb)));
end $function$
;

CREATE OR REPLACE FUNCTION public.tinh_hinh_clb(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  -- ngưỡng cờ
  c_ngay_lau    constant integer := 14;    -- số ngày không ghi điểm danh
  c_buoi_xet    constant integer := 3;     -- số buổi mỗi nửa để so xu hướng
  c_giam        constant numeric := 0.15;  -- giảm 15 điểm phần trăm
  c_vang_em     constant integer := 3;     -- ít nhất từng này học sinh hay vắng
  c_vang_ti_le  constant numeric := 0.20;  -- và ít nhất 20 % sĩ số
  c_vang_buoi   constant integer := 2;     -- "hay vắng": vắng không phép >= 2 trong 3 buổi (D6)
  t           public.term;
  v_hom_nay   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_cong_bo   date;
  v_tu        date;
  v_den       date;
  v_clb       jsonb;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null or not public.term_admin(p_term) then return app.loi_ql1('khong_du_quyen'); end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED') then return app.loi_ql1('sai_giai_doan_cho'); end if;
  -- ngày công bố ĐẦU TIÊN (như BS1); không có thì không đoán
  select (min(a.at) at time zone 'Asia/Ho_Chi_Minh')::date into v_cong_bo
    from public.audit_log a
   where a.action = 'chuyen_giai_doan' and a.entity = 'term' and a.entity_id = p_term and a.after ->> 'phase' = 'PUBLISHED';
  select k.tu, k.den into v_tu, v_den from public.term_calendar k where k.term_id = p_term;

  with cho as (
    select h.club_id, h.membership_id from app.cho_hien_tai(p_term) h where h.club_id is not null
  ), si_so as (
    select x.club_id, count(*)::integer as so_em,
           count(*) filter (where app.vang_gan_day(x.club_id, x.membership_id) >= c_vang_buoi)::integer as so_em_hay_vang
      from cho x group by x.club_id
  ), buoi as (
    select s.id, s.club_id, s.ngay, row_number() over (partition by s.club_id order by s.ngay desc) as thu_tu
      from public.attendance_session s where s.term_id = p_term
  ), buoi_tong as (
    select b.club_id, count(*)::integer as so_buoi, max(b.ngay) as buoi_cuoi from buoi b group by b.club_id
  ), diem as (
    select b.club_id,
           count(*) filter (where k.trang_thai = 'co_mat')::integer as co_mat,
           count(*) filter (where k.trang_thai = 'vang')::integer as vang,
           count(*) filter (where k.trang_thai = 'vang_phep')::integer as vang_phep,
           count(*) as tat_ca,
           count(*) filter (where b.thu_tu <= c_buoi_xet) as cuoi_tat_ca,
           count(*) filter (where b.thu_tu <= c_buoi_xet and k.trang_thai = 'co_mat') as cuoi_co_mat,
           count(*) filter (where b.thu_tu > c_buoi_xet and b.thu_tu <= 2 * c_buoi_xet) as truoc_tat_ca,
           count(*) filter (where b.thu_tu > c_buoi_xet and b.thu_tu <= 2 * c_buoi_xet and k.trang_thai = 'co_mat') as truoc_co_mat
      from buoi b join public.attendance_mark k on k.session_id = b.id group by b.club_id
  ), dong as (
    select c.id, c.name, d.label as buoi,
           coalesce(s.so_em, 0) as so_em, coalesce(s.so_em_hay_vang, 0) as so_em_hay_vang,
           coalesce(bt.so_buoi, 0) as so_buoi, bt.buoi_cuoi,
           coalesce(m.co_mat, 0) as co_mat, coalesce(m.vang, 0) as vang, coalesce(m.vang_phep, 0) as vang_phep,
           m.co_mat::numeric / nullif(m.tat_ca, 0) as ti_le,
           case when bt.so_buoi >= 2 * c_buoi_xet then m.cuoi_co_mat::numeric / nullif(m.cuoi_tat_ca, 0) end as cuoi,
           case when bt.so_buoi >= 2 * c_buoi_xet then m.truoc_co_mat::numeric / nullif(m.truoc_tat_ca, 0) end as truoc,
           -- mốc đếm: buổi cuối, chưa có thì ngày công bố; lịch sinh hoạt bắt đầu muộn hơn thì đếm từ đó
           case when coalesce(bt.buoi_cuoi, v_cong_bo) is null then null
                else greatest(coalesce(bt.buoi_cuoi, v_cong_bo), v_tu) end as moc
      from public.club c
      join public.session_day d on d.id = c.day_id
      left join si_so s on s.club_id = c.id
      left join buoi_tong bt on bt.club_id = c.id
      left join diem m on m.club_id = c.id
     where c.term_id = p_term
  ), co_dong as (
    select x.*, array_remove(array[
             case when x.so_em > 0 and t.phase <> 'ARCHIVED' and (v_tu is null or v_hom_nay between v_tu and v_den)
                       and v_hom_nay - x.moc >= c_ngay_lau then 'lau_chua_diem_danh' end,
             case when x.truoc - x.cuoi >= c_giam then 'giam' end,
             case when x.so_em_hay_vang >= c_vang_em and x.so_em_hay_vang >= x.so_em * c_vang_ti_le then 'nhieu_hoc_sinh_vang' end
           ], null) as co
      from dong x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', y.id, 'name', y.name, 'buoi', y.buoi, 'so_em', y.so_em, 'so_buoi', y.so_buoi, 'buoi_cuoi', y.buoi_cuoi,
           'co_mat', y.co_mat, 'vang', y.vang, 'vang_phep', y.vang_phep,
           'ti_le', round(y.ti_le, 4), 'ti_le_3_cuoi', round(y.cuoi, 4), 'ti_le_3_truoc', round(y.truoc, 4),
           'so_em_hay_vang', y.so_em_hay_vang, 'so_ngay', v_hom_nay - y.moc, 'co', to_jsonb(y.co))
         -- CLB cần xem lên trước, sau đó theo tên: không xếp hạng
         order by (cardinality(y.co) = 0), y.name, y.id), '[]'::jsonb)
    into v_clb from co_dong y;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase), 'clb', v_clb));
end $function$
;

drop function if exists public.them_ngay_nghi(uuid, text, date, date);
drop function if exists public.xoa_ngay_nghi(uuid);
drop function if exists public.bao_ngay_nghi(uuid);
drop function if exists app.ngay_nghi_clb(uuid, date, date);
drop function if exists app.ngay_nghi_anh_huong(uuid, date, date);
drop function if exists app.ngay_nghi_nguoi(uuid, date, date);
drop table if exists public.term_ngay_nghi;
