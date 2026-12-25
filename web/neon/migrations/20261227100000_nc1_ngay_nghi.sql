-- NC1: quản trị trường nhập ngày nghỉ hay kỳ nghỉ MỘT lần, mọi câu lạc bộ cùng nghỉ; trang học sinh, giáo viên, điểm danh và
-- tệp lịch theo đó. Một ngày là ngày nghỉ khi câu lạc bộ đã báo nghỉ (BN1) HOẶC trường nghỉ; buổi đã điểm danh thì không.
--
--  term_ngay_nghi                               mỗi dòng một đợt (tên học sinh đọc được, tu .. den). Chỉ đọc qua hàm.
--  app.ngay_nghi_clb(club, tu, den)             nguồn DUY NHẤT của «câu lạc bộ này nghỉ ngày nào», gộp hai nguồn.
--  public.them_ngay_nghi / xoa_ngay_nghi        admin trường (term_admin); không gửi gì khi thêm.
--  public.bao_ngay_nghi                         gửi thông báo, một lần cho mỗi đợt.
--  Định nghĩa lại (chỉ đổi nguồn ngày nghỉ): chan_buoi_nghi, bao_nghi_buoi, mo_lai_buoi, bao_doi_phong, lich_cua_toi,
--  nhat_ky_buoi, lich_hoc_ky (thêm ngay_nghi), tinh_hinh_clb (ngày nghỉ không tính là «lâu chưa điểm danh»).
-- Không có gì ở đây đi vào phân bổ, điểm, cờ hay Sổ nhập (CLAUDE.md rule 2). Chép học kỳ không chép ngày nghỉ.

create table if not exists public.term_ngay_nghi (
  id         uuid primary key default gen_random_uuid(),
  term_id    uuid not null references public.term (id) on delete cascade,
  ten        text not null check (char_length(ten) between 1 and 100),
  tu         date not null,
  den        date not null,
  da_bao_luc timestamptz,
  created_by uuid,
  created_at timestamptz not null default clock_timestamp(),
  check (den >= tu and den - tu < 60)
);
create index if not exists term_ngay_nghi_term_idx on public.term_ngay_nghi (term_id, tu);
alter table public.term_ngay_nghi enable row level security;
revoke all on public.term_ngay_nghi from anonymous, authenticated;
grant all on public.term_ngay_nghi to service_role;
select app.gan_chan_chi_doc('public.term_ngay_nghi');

-- ------------------------------------------------------------------ hàm phụ (chỉ các hàm SECURITY DEFINER bên dưới gọi)
-- Mỗi ngày một dòng; ngày trường nghỉ thắng buổi câu lạc bộ tự báo. tu / den rỗng = không giới hạn.
create or replace function app.ngay_nghi_clb(p_club uuid, p_tu date, p_den date)
returns table (ngay date, ly_do text, chung boolean)
language sql stable security definer set search_path = ''
as $$
  select distinct on (x.ngay) x.ngay, x.ly_do, x.chung
    from (
      select g.g::date as ngay, n.ten as ly_do, true as chung, n.created_at
        from public.club c
        join public.term_ngay_nghi n on n.term_id = c.term_id
        cross join lateral generate_series(greatest(n.tu, p_tu)::timestamp, least(n.den, p_den)::timestamp, interval '1 day') g
       where c.id = p_club
      union all
      select b.ngay, b.ly_do, false, b.created_at
        from public.club_buoi_nghi b
       where b.club_id = p_club and (p_tu is null or b.ngay >= p_tu) and (p_den is null or b.ngay <= p_den)
    ) x
   where not exists (select 1 from public.attendance_session s where s.club_id = p_club and s.ngay = x.ngay)
   order by x.ngay, x.chung desc, x.created_at
$$;

-- Câu lạc bộ có buổi trong khoảng và số buổi. Chưa đặt lịch thì không biết được: coi là có (0 buổi đếm được).
create or replace function app.ngay_nghi_anh_huong(p_term uuid, p_tu date, p_den date)
returns table (club_id uuid, so_buoi integer)
language sql stable security definer set search_path = ''
as $$
  select c.id, case when dt.thu is null or k.term_id is null then 0 else x.n end
    from public.club c
    left join public.day_time dt on dt.day_id = c.day_id
    left join public.term_calendar k on k.term_id = c.term_id
    left join lateral (
      select count(*)::integer as n
        from generate_series(greatest(p_tu, k.tu)::timestamp, least(p_den, k.den)::timestamp, interval '1 day') g
       where extract(isodow from g.g) = dt.thu
         and not exists (select 1 from public.attendance_session s where s.club_id = c.id and s.ngay = g.g::date)) x on true
   where c.term_id = p_term and (dt.thu is null or k.term_id is null or x.n > 0)
$$;

-- Người nhận tin: học sinh đang giữ chỗ và giáo viên của các câu lạc bộ bị ảnh hưởng, mỗi người một dòng.
create or replace function app.ngay_nghi_nguoi(p_term uuid, p_tu date, p_den date)
returns table (user_id uuid, vai text)
language sql stable security definer set search_path = ''
as $$
  with clb as (select a.club_id from app.ngay_nghi_anh_huong(p_term, p_tu, p_den) a)
  select distinct on (x.user_id) x.user_id, x.vai
    from (
      select cs.user_id, 'giao_vien'::text as vai                    -- như is_club_staff: tư cách ở trường còn hiệu lực
        from public.club_staff cs join clb on clb.club_id = cs.club_id
       where exists (select 1 from public.membership s join public.term tm on tm.org_id = s.org_id
                      where tm.id = p_term and s.user_id = cs.user_id and s.role = 'club_staff' and s.status = 'active')
      union all
      select m.user_id, 'hoc_sinh'
        from app.cho_hien_tai(p_term) h
        join clb on clb.club_id = h.club_id
        join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active' and m.user_id is not null
    ) x
   order by x.user_id, x.vai
$$;

revoke all on function app.ngay_nghi_clb(uuid, date, date), app.ngay_nghi_anh_huong(uuid, date, date),
  app.ngay_nghi_nguoi(uuid, date, date) from public, anonymous, authenticated;

-- ------------------------------------------------------------------ ghi
create or replace function public.them_ngay_nghi(p_term uuid, p_ten text, p_tu date, p_den date) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  k public.term_calendar;
  v_ten text := btrim(coalesce(p_ten, ''));
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_id uuid;
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null or not public.term_admin(p_term) then return app.loi_d2('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d2('che_do_chi_doc'); end if;
  perform 1 from public.term where id = p_term for no key update;     -- tuần tự hoá giới hạn 30 đợt và bấm hai lần
  if t.phase = 'ARCHIVED' then return app.loi_d2('sai_giai_doan_cho'); end if;
  if char_length(v_ten) not between 1 and 100 then return app.loi_d2('ten_ngay_nghi_sai'); end if;
  if p_tu is null or p_den is null or p_den < p_tu or p_den - p_tu >= 60 or p_den < v_hom_nay then
    return app.loi_d2('ngay_nghi_sai');
  end if;
  select * into k from public.term_calendar where term_id = p_term;
  if k.term_id is not null and (p_tu < k.tu or p_den > k.den) then return app.loi_d2('ngay_nghi_ngoai_lich'); end if;
  select n.id into v_id from public.term_ngay_nghi n where n.term_id = p_term and n.ten = v_ten and n.tu = p_tu and n.den = p_den;
  if v_id is not null then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id));
  end if;
  if (select count(*) from public.term_ngay_nghi n where n.term_id = p_term) >= 30 then
    return app.loi_d2('qua_nhieu_ngay_nghi', jsonb_build_object('toi_da', 30));
  end if;
  insert into public.term_ngay_nghi (term_id, ten, tu, den, created_by) values (p_term, v_ten, p_tu, p_den, v_uid)
  returning id into v_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'them_ngay_nghi', 'term', p_term, jsonb_build_object('ten', v_ten, 'tu', p_tu, 'den', p_den));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id));
end $$;

-- Chưa bắt đầu (tính cả hôm nay): xoá. Đã bắt đầu: giữ các ngày đã qua (kết thúc hôm qua). Đã qua hết: không đổi.
-- Đã gửi tin thì đúng những người đó được báo là sinh hoạt như thường.
create or replace function public.xoa_ngay_nghi(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  n public.term_ngay_nghi;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_so integer := 0;
  v_tu date;
  v_den date;
  v_ngay integer;
begin
  select * into n from public.term_ngay_nghi where id = p_id;
  if v_uid is null or n.id is null or not public.term_admin(n.term_id) then return app.loi_d2('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d2('che_do_chi_doc'); end if;
  select * into t from public.term where id = n.term_id;
  perform 1 from public.term where id = n.term_id for no key update;
  select * into n from public.term_ngay_nghi where id = p_id for update;     -- bấm hai lần chỉ gửi một lần
  if n.id is null then return app.loi_d2('khong_du_quyen'); end if;
  if t.phase = 'ARCHIVED' then return app.loi_d2('sai_giai_doan_cho'); end if;
  if n.den < v_hom_nay then return app.loi_d2('ngay_nghi_da_qua'); end if;
  -- Chỉ những ngày còn lại KHÔNG thuộc đợt khác mới sinh hoạt lại; không còn ngày nào thì không báo.
  if n.da_bao_luc is not null then
    select min(g.g::date), max(g.g::date), count(*) into v_tu, v_den, v_ngay
      from generate_series(greatest(n.tu, v_hom_nay)::timestamp, n.den::timestamp, interval '1 day') g
     where not exists (select 1 from public.term_ngay_nghi o
                        where o.term_id = n.term_id and o.id <> n.id and g.g::date between o.tu and o.den);
  end if;
  if v_tu is not null then
    insert into public.notification (user_id, org_id, kind, payload)
    select x.user_id, t.org_id, 'ngay_nghi_huy',
           x.payload || jsonb_build_object('tu', v_tu, 'den', v_den, 'mot_phan', v_den - v_tu + 1 > v_ngay)
      from (select distinct on (y.user_id) y.user_id, y.payload from public.notification y
             where y.kind = 'ngay_nghi' and y.payload ->> 'ngay_nghi_id' = n.id::text
             order by y.user_id, y.created_at desc) x;
    get diagnostics v_so = row_count;
  end if;
  if n.tu >= v_hom_nay then
    delete from public.term_ngay_nghi where id = p_id;
  else
    update public.term_ngay_nghi set den = v_hom_nay - 1 where id = p_id;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'xoa_ngay_nghi', 'term', n.term_id, jsonb_build_object('ten', n.ten, 'tu', n.tu, 'den', n.den),
          jsonb_build_object('so_nhan', v_so));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('so_nhan', v_so));
end $$;

create or replace function public.bao_ngay_nghi(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  n public.term_ngay_nghi;
  t public.term;
  v_so integer;
begin
  select * into n from public.term_ngay_nghi where id = p_id;
  if v_uid is null or n.id is null or not public.term_admin(n.term_id) then return app.loi_d2('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d2('che_do_chi_doc'); end if;
  select * into t from public.term where id = n.term_id;
  select * into n from public.term_ngay_nghi where id = p_id for update;
  if n.id is null then return app.loi_d2('khong_du_quyen'); end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d2('sai_giai_doan_cho'); end if;
  if n.den < (now() at time zone 'Asia/Ho_Chi_Minh')::date then return app.loi_d2('ngay_nghi_da_qua'); end if;
  if n.da_bao_luc is not null then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_gui', false, 'so_nhan', 0));
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select x.user_id, t.org_id, 'ngay_nghi',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'ngay_nghi_id', n.id, 'ten', n.ten, 'tu', n.tu, 'den', n.den, 'vai', x.vai)
    from app.ngay_nghi_nguoi(n.term_id, greatest(n.tu, (now() at time zone 'Asia/Ho_Chi_Minh')::date), n.den) x;   -- ngày đã qua không tính
  get diagnostics v_so = row_count;
  if v_so = 0 then return app.loi_d2('khong_co_nguoi_nhan'); end if;       -- chưa ai để báo: đợt nghỉ vẫn gửi được sau
  update public.term_ngay_nghi set da_bao_luc = clock_timestamp() where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'bao_ngay_nghi', 'term', n.term_id, jsonb_build_object('ten', n.ten, 'so_nhan', v_so));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_gui', true, 'so_nhan', v_so));
end $$;

revoke all on function public.them_ngay_nghi(uuid, text, date, date), public.xoa_ngay_nghi(uuid), public.bao_ngay_nghi(uuid)
  from public, anonymous, authenticated;
grant execute on function public.them_ngay_nghi(uuid, text, date, date), public.xoa_ngay_nghi(uuid), public.bao_ngay_nghi(uuid)
  to authenticated, service_role;

-- ------------------------------------------------------------------ định nghĩa lại: chỉ đổi nguồn ngày nghỉ
create or replace function app.chan_buoi_nghi() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.club where id = new.club_id for share;
  if exists (select 1 from app.ngay_nghi_clb(new.club_id, new.ngay, new.ngay)) then
    raise exception using errcode = 'P0001', message = 'buoi_da_nghi';
  end if;
  return new;
end $$;

create or replace function public.bao_nghi_buoi(p_club uuid, p_ngay date, p_ly_do text, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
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
  if exists (select 1 from app.ngay_nghi_clb(p_club, p_ngay, p_ngay)) then   -- kể cả ngày nghỉ chung: không ghi, không gửi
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
end $$;

create or replace function public.mo_lai_buoi(p_club uuid, p_ngay date, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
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
  if exists (select 1 from app.ngay_nghi_clb(p_club, p_ngay, p_ngay) n where n.chung) then
    return app.loi_d6('ngay_nghi_chung');
  end if;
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
end $$;

create or replace function public.bao_doi_phong(p_club uuid, p_ngay date, p_dia_diem text, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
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
  if exists (select 1 from app.ngay_nghi_clb(p_club, p_ngay, p_ngay) n where n.chung) then
    return app.loi_d6('ngay_nghi_chung');
  end if;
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
end $$;

create or replace function public.lich_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
                                                         'nghi', coalesce((select jsonb_agg(jsonb_build_object('ngay', n.ngay, 'ly_do', n.ly_do, 'chung', n.chung) order by n.ngay)
                                                                             from app.ngay_nghi_clb(cl.id, (now() at time zone 'Asia/Ho_Chi_Minh')::date, null) n
                                                                            where not n.chung or extract(isodow from n.ngay) = dt.thu), '[]'::jsonb))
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
end $$;

create or replace function public.nhat_ky_buoi(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
      select jsonb_agg(jsonb_build_object('ngay', n.ngay, 'ly_do', n.ly_do, 'chung', n.chung) order by n.ngay)
        from app.ngay_nghi_clb(p_club, null, null) n), '[]'::jsonb),
    'so_nhan', (select count(distinct m.user_id) from app.cho_hien_tai(c.term_id) h
                  join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active' and m.user_id is not null
                 where h.club_id = p_club),
    'lich', (select jsonb_build_object('tu', tc.tu, 'den', tc.den, 'thu', dt.thu, 'ket_thuc', to_char(dt.ket_thuc, 'HH24:MI'))
               from public.term_calendar tc join public.day_time dt on dt.day_id = c.day_id where tc.term_id = c.term_id)));
end $$;

create or replace function public.lich_hoc_ky(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
                       where s.term_id = p_term), '[]'::jsonb),
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'giai_doan', (select phase from public.term where id = p_term),
    'ngay_nghi', coalesce((select jsonb_agg(jsonb_build_object(
          'id', n.id, 'ten', n.ten, 'tu', n.tu, 'den', n.den, 'da_bao', n.da_bao_luc is not null,
          'so_buoi', (select coalesce(sum(a.so_buoi), 0) from app.ngay_nghi_anh_huong(p_term, n.tu, n.den) a),
          'so_nguoi', (select count(*) from app.ngay_nghi_nguoi(p_term, greatest(n.tu, (now() at time zone 'Asia/Ho_Chi_Minh')::date), n.den)
                        where n.den >= (now() at time zone 'Asia/Ho_Chi_Minh')::date),
          'so_da_bao', (select count(distinct x.user_id) from public.notification x
                         where x.kind = 'ngay_nghi' and x.payload ->> 'ngay_nghi_id' = n.id::text))
        order by n.tu, n.den, n.created_at)
      from public.term_ngay_nghi n where n.term_id = p_term), '[]'::jsonb)));
end $$;

create or replace function public.tinh_hinh_clb(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
                       and v_hom_nay - x.moc   -- NC1: ngày nghỉ (chung và của câu lạc bộ) không tính
                           - (select count(*) from app.ngay_nghi_clb(x.id, x.moc + 1, v_hom_nay)) >= c_ngay_lau then 'lau_chua_diem_danh' end,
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
end $$;
