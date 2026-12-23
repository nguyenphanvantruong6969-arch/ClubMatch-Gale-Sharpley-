-- QL6: sự kiện CLB ngoài buổi thường: đề xuất -> admin duyệt -> học sinh đăng ký -> điểm danh và tổng kết.
--
--  club_event           de_xuat -> da_duyet | tu_choi; da_duyet -> tong_ket; de_xuat / da_duyet -> huy.
--                       so_cho null = không giới hạn; chi_thanh_vien = chỉ học sinh đang giữ chỗ ở CLB được đăng ký.
--  club_event_signup    đăng ký; co_mat được đánh dấu khi tổng kết. Hết chỗ thì thôi, không có danh sách chờ.
-- Duyệt: chỉ admin của trường. Đề xuất, huỷ, tổng kết: giáo viên CLB hoặc admin. Bảng chỉ đọc qua hàm.
-- Không đi vào phân bổ (CLAUDE.md rule 2).

create table if not exists public.club_event (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organization (id) on delete cascade,
  term_id        uuid not null references public.term (id) on delete cascade,
  club_id        uuid not null references public.club (id) on delete cascade,
  ten            text not null check (char_length(ten) between 1 and 120),
  mo_ta          text not null default '' check (char_length(mo_ta) <= 2000),
  dia_diem       text not null default '' check (char_length(dia_diem) <= 120),
  ngay           date not null,
  so_phut        integer check (so_phut between 1 and 1440),
  so_cho         integer check (so_cho between 1 and 2000),
  chi_thanh_vien boolean not null default false,
  trang_thai     text not null default 'de_xuat' check (trang_thai in ('de_xuat', 'da_duyet', 'tu_choi', 'tong_ket', 'huy')),
  ly_do          text not null default '' check (char_length(ly_do) <= 500),
  tong_ket       text not null default '' check (char_length(tong_ket) <= 2000),
  created_by     uuid,
  duyet_boi      uuid,
  created_at     timestamptz not null default clock_timestamp()
);
create index if not exists club_event_term_idx on public.club_event (term_id, ngay);
create index if not exists club_event_club_idx on public.club_event (club_id);

create table if not exists public.club_event_signup (
  event_id      uuid not null references public.club_event (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  co_mat        boolean not null default false,
  created_at    timestamptz not null default clock_timestamp(),
  primary key (event_id, membership_id)
);
create index if not exists club_event_signup_ms_idx on public.club_event_signup (membership_id);

alter table public.club_event enable row level security;
alter table public.club_event_signup enable row level security;
revoke all on public.club_event, public.club_event_signup from anonymous, authenticated;
grant all on public.club_event, public.club_event_signup to service_role;
select app.gan_chan_chi_doc('public.club_event');
select app.gan_chan_chi_doc('public.club_event_signup');

create or replace function public.de_xuat_su_kien(p_club uuid, p_ten text, p_mo_ta text, p_dia_diem text, p_ngay date,
                                                  p_so_phut integer, p_so_cho integer, p_chi_thanh_vien boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_ten text := btrim(coalesce(p_ten, ''));
  v_mt text := btrim(coalesce(p_mo_ta, ''));
  v_dd text := btrim(coalesce(p_dia_diem, ''));
  v_id uuid;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay not between v_hom_nay and v_hom_nay + 200 then return app.loi_d6('ngay_su_kien_sai'); end if;
  if char_length(v_ten) not between 1 and 120 or char_length(v_mt) > 2000 or char_length(v_dd) > 120
     or p_so_phut not between 1 and 1440 or p_so_cho not between 1 and 2000 then
    return app.loi_d6('du_lieu_sai');
  end if;
  perform 1 from public.club where id = p_club for no key update;
  if (select count(*) from public.club_event e where e.club_id = p_club and e.trang_thai = 'de_xuat') >= 10 then
    return app.loi_d6('qua_nhieu_de_xuat', jsonb_build_object('toi_da', 10));
  end if;
  insert into public.club_event (org_id, term_id, club_id, ten, mo_ta, dia_diem, ngay, so_phut, so_cho, chi_thanh_vien, created_by)
  values (t.org_id, t.id, p_club, v_ten, v_mt, v_dd, p_ngay, p_so_phut, p_so_cho, coalesce(p_chi_thanh_vien, false), v_uid)
  returning id into v_id;
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, t.org_id, 'su_kien_de_xuat',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'event_id', v_id)
    from public.membership m
   where m.org_id = t.org_id and m.role = 'school_admin' and m.status = 'active' and m.user_id is not null and m.user_id <> v_uid;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'de_xuat_su_kien', 'club_event', v_id, jsonb_build_object('club_id', p_club, 'ten', v_ten, 'ngay', p_ngay));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id));
end $$;

create or replace function public.duyet_su_kien(p_id uuid, p_dong_y boolean, p_ly_do text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  e public.club_event;
  t public.term;
  v_clb text;
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into e from public.club_event where id = p_id for update;
  if e.id is null or not public.term_admin(e.term_id) then return app.loi_d6('khong_du_quyen'); end if;
  if e.trang_thai <> 'de_xuat' or p_dong_y is null then return app.loi_d6('su_kien_da_xu_ly'); end if;
  if char_length(v_ly_do) > 500 then return app.loi_d6('du_lieu_sai'); end if;
  if not p_dong_y and v_ly_do = '' then return app.loi_d6('thieu_ly_do'); end if;
  if p_dong_y then
    if not exists (select 1 from public.term x where x.id = e.term_id and x.phase in ('PUBLISHED', 'APPEAL', 'MONITORING')) then
      return app.loi_d6('sai_giai_doan_cho');
    end if;
    if e.ngay < (now() at time zone 'Asia/Ho_Chi_Minh')::date then return app.loi_d6('ngay_su_kien_sai'); end if;
  end if;
  update public.club_event set trang_thai = case when p_dong_y then 'da_duyet' else 'tu_choi' end, ly_do = v_ly_do, duyet_boi = v_uid
   where id = p_id;
  select * into t from public.term where id = e.term_id;
  select name into v_clb from public.club where id = e.club_id;
  insert into public.notification (user_id, org_id, kind, payload)
  select e.created_by, e.org_id, 'su_kien_duyet',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', v_clb, 'event_id', e.id, 'dong_y', p_dong_y,
                            'quan_tri', exists (select 1 from public.membership m where m.user_id = e.created_by and m.org_id = e.org_id
                                                   and m.role = 'school_admin' and m.status = 'active'))
   where e.created_by is not null and e.created_by <> v_uid;
  if p_dong_y then
    insert into public.notification (user_id, org_id, kind, payload)
    select m.user_id, e.org_id, 'su_kien_moi',
           jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', v_clb, 'event_id', e.id)
      from app.cho_hien_tai(e.term_id) h join public.membership m on m.id = h.membership_id
     where h.club_id = e.club_id and m.user_id is not null;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (e.org_id, v_uid, 'duyet_su_kien', 'club_event', p_id, jsonb_build_object('dong_y', p_dong_y));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

create or replace function public.huy_su_kien(p_id uuid, p_ly_do text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  e public.club_event;
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into e from public.club_event where id = p_id for update;
  if e.id is null or not app.duoc_diem_danh(e.club_id) then return app.loi_d6('khong_du_quyen'); end if;
  if e.trang_thai not in ('de_xuat', 'da_duyet') then return app.loi_d6('su_kien_da_xu_ly'); end if;
  if v_ly_do = '' then return app.loi_d6('thieu_ly_do'); end if;
  if char_length(v_ly_do) > 500 then return app.loi_d6('du_lieu_sai'); end if;
  update public.club_event set trang_thai = 'huy', ly_do = v_ly_do where id = p_id;
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, e.org_id, 'su_kien_huy',
         jsonb_build_object('term_id', e.term_id, 'term_name', t.name, 'event_id', e.id)
    from public.club_event_signup s
    join public.membership m on m.id = s.membership_id
    join public.term t on t.id = e.term_id
   where s.event_id = p_id and m.user_id is not null;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (e.org_id, v_uid, 'huy_su_kien', 'club_event', p_id, jsonb_build_object('ly_do', v_ly_do));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

create or replace function public.tong_ket_su_kien(p_id uuid, p_co_mat uuid[], p_tong_ket text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  e public.club_event;
  v_tk text := btrim(coalesce(p_tong_ket, ''));
  v_n integer;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into e from public.club_event where id = p_id for update;
  if e.id is null or not app.duoc_diem_danh(e.club_id) then return app.loi_d6('khong_du_quyen'); end if;
  if e.trang_thai not in ('da_duyet', 'tong_ket') then return app.loi_d6('su_kien_da_xu_ly'); end if;
  if e.ngay > (now() at time zone 'Asia/Ho_Chi_Minh')::date then return app.loi_d6('chua_toi_ngay'); end if;
  if char_length(v_tk) > 2000 or cardinality(coalesce(p_co_mat, '{}'::uuid[])) > 2000 then return app.loi_d6('du_lieu_sai'); end if;
  update public.club_event_signup set co_mat = membership_id = any (coalesce(p_co_mat, '{}'::uuid[])) where event_id = p_id;
  select count(*) into v_n from public.club_event_signup where event_id = p_id and co_mat;
  update public.club_event set trang_thai = 'tong_ket', tong_ket = v_tk where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (e.org_id, v_uid, 'tong_ket_su_kien', 'club_event', p_id, jsonb_build_object('so_em_co_mat', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('so_em', v_n));
end $$;

create or replace function app.su_kien_json(e public.club_event) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', e.id, 'club_id', e.club_id, 'club_name', c.name, 'ten', e.ten, 'mo_ta', e.mo_ta,
           'dia_diem', e.dia_diem, 'ngay', e.ngay, 'so_phut', e.so_phut, 'so_cho', e.so_cho, 'chi_thanh_vien', e.chi_thanh_vien,
           'trang_thai', e.trang_thai, 'ly_do', e.ly_do, 'tong_ket', e.tong_ket,
           'so_dang_ky', (select count(*) from public.club_event_signup s where s.event_id = e.id),
           'so_co_mat', (select count(*) from public.club_event_signup s where s.event_id = e.id and s.co_mat))
    from public.club c where c.id = e.club_id
$$;
revoke all on function app.su_kien_json(public.club_event) from public;

create or replace function public.su_kien_quan_ly(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
  v_admin boolean;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null then return app.loi_d6('khong_du_quyen'); end if;
  v_admin := public.term_admin(p_term);
  if not v_admin and not exists (select 1 from public.club c where c.term_id = p_term and public.is_club_staff(c.id)) then
    return app.loi_d6('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'la_admin', v_admin,
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'clb', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.name)
                       from public.club c where c.term_id = p_term and (v_admin or public.is_club_staff(c.id))), '[]'::jsonb),
    'su_kien', coalesce((
      select jsonb_agg(app.su_kien_json(e) order by (e.trang_thai <> 'de_xuat'), e.ngay desc, e.id)
        from public.club_event e where e.term_id = p_term and (v_admin or public.is_club_staff(e.club_id))), '[]'::jsonb)));
end $$;

create or replace function public.su_kien_chi_tiet(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  e public.club_event;
begin
  select * into e from public.club_event where id = p_id;
  if app.uid() is null or e.id is null or not app.duoc_diem_danh(e.club_id) then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'su_kien', app.su_kien_json(e),
    'term_id', e.term_id,
    'la_admin', public.term_admin(e.term_id),
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'dang_ky', coalesce((
      select jsonb_agg(jsonb_build_object('membership_id', s.membership_id, 'ten', app.ten_hs(s.membership_id),
               'lop', coalesce(m.class_name, ''), 'co_mat', s.co_mat) order by m.class_name, app.ten_hs(s.membership_id), s.membership_id)
        from public.club_event_signup s join public.membership m on m.id = s.membership_id where s.event_id = p_id), '[]'::jsonb)));
end $$;

-- Học sinh: sự kiện đã duyệt còn đăng ký được (từ hôm nay) và sự kiện đã tham gia (đã tổng kết, được đánh dấu có mặt).
create or replace function public.su_kien_cua_toi(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ms uuid;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if app.uid() is null then return app.loi_d6('khong_dang_nhap'); end if;
  select m.id into v_ms from public.membership m
   where m.user_id = app.uid() and m.org_id = p_org and m.role = 'student' and m.status = 'active';
  if v_ms is null then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'sap_toi', coalesce((
      select jsonb_agg((app.su_kien_json(e) - 'so_co_mat' - 'ly_do' - 'tong_ket') || jsonb_build_object(
               'da_dang_ky', exists (select 1 from public.club_event_signup s where s.event_id = e.id and s.membership_id = v_ms))
             order by e.ngay, e.id)
        from public.club_event e
       where e.org_id = p_org and e.trang_thai = 'da_duyet' and e.ngay >= v_hom_nay
         and exists (select 1 from public.term x where x.id = e.term_id and x.phase in ('PUBLISHED', 'APPEAL', 'MONITORING'))
         and (not e.chi_thanh_vien
              or exists (select 1 from app.cho_hien_tai(e.term_id) h where h.membership_id = v_ms and h.club_id = e.club_id))), '[]'::jsonb),
    'da_tham_gia', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'ten', e.ten, 'club_name', c.name, 'ngay', e.ngay, 'so_phut', e.so_phut)
             order by e.ngay desc, e.id)
        from public.club_event_signup s
        join public.club_event e on e.id = s.event_id and e.trang_thai = 'tong_ket'
        join public.club c on c.id = e.club_id
       where s.membership_id = v_ms and s.co_mat and e.org_id = p_org), '[]'::jsonb)));
end $$;

create or replace function public.dang_ky_su_kien(p_id uuid, p_dang_ky boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  e public.club_event;
  v_ms uuid;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into e from public.club_event where id = p_id for update;     -- tuần tự hoá giới hạn số chỗ
  if e.id is null then return app.loi_d6('khong_du_quyen'); end if;
  select m.id into v_ms from public.membership m
   where m.user_id = v_uid and m.org_id = e.org_id and m.role = 'student' and m.status = 'active';
  if v_ms is null then return app.loi_d6('khong_du_quyen'); end if;
  if e.trang_thai <> 'da_duyet' or e.ngay < (now() at time zone 'Asia/Ho_Chi_Minh')::date
     or not exists (select 1 from public.term x where x.id = e.term_id and x.phase in ('PUBLISHED', 'APPEAL', 'MONITORING')) then
    return app.loi_d6('su_kien_dong_dang_ky');
  end if;
  if not coalesce(p_dang_ky, false) then
    delete from public.club_event_signup where event_id = p_id and membership_id = v_ms;
  else
    if e.chi_thanh_vien and not exists (select 1 from app.cho_hien_tai(e.term_id) h where h.membership_id = v_ms and h.club_id = e.club_id) then
      return app.loi_d6('su_kien_chi_thanh_vien');
    end if;
    if exists (select 1 from public.club_event_signup where event_id = p_id and membership_id = v_ms) then
      return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('dang_ky', true));
    end if;
    if e.so_cho is not null and (select count(*) from public.club_event_signup where event_id = p_id) >= e.so_cho then
      return app.loi_d6('su_kien_het_cho');
    end if;
    insert into public.club_event_signup (event_id, term_id, membership_id) values (p_id, e.term_id, v_ms);
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('dang_ky', coalesce(p_dang_ky, false)));
end $$;

revoke all on function public.de_xuat_su_kien(uuid, text, text, text, date, integer, integer, boolean), public.duyet_su_kien(uuid, boolean, text),
  public.huy_su_kien(uuid, text), public.tong_ket_su_kien(uuid, uuid[], text), public.su_kien_quan_ly(uuid), public.su_kien_chi_tiet(uuid),
  public.su_kien_cua_toi(uuid), public.dang_ky_su_kien(uuid, boolean) from public, anonymous, authenticated;
grant execute on function public.de_xuat_su_kien(uuid, text, text, text, date, integer, integer, boolean), public.duyet_su_kien(uuid, boolean, text),
  public.huy_su_kien(uuid, text), public.tong_ket_su_kien(uuid, uuid[], text), public.su_kien_quan_ly(uuid), public.su_kien_chi_tiet(uuid),
  public.su_kien_cua_toi(uuid), public.dang_ky_su_kien(uuid, boolean) to authenticated, service_role;
