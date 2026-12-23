-- QL4: ban cán sự CLB. Trưởng / phó điểm danh hộ và soạn nháp thông báo để giáo viên duyệt.
--
--  club_officer          giáo viên CLB / admin bổ nhiệm trong số học sinh đang giữ chỗ: 1 trưởng, tối đa 2 phó.
--                        Quyền chỉ còn khi em vẫn đang giữ chỗ ở CLB.
--  attendance_mark.ho    true = do ban cán sự ghi. Giáo viên ghi hay sửa thì về false (trigger).
--  Điểm danh hộ: hôm nay và 7 ngày trước; buổi giáo viên đã ghi thì không sửa được. Ban cán sự chỉ thấy tên, lớp và
--  trạng thái của buổi đang ghi: không mã học sinh, không lịch sử vắng của bạn. Trả chỗ vẫn chỉ giáo viên / admin.
--  club_notice_draft     nháp của ban cán sự; CHỈ gửi khi giáo viên duyệt (dùng đúng public.dang_thong_bao_clb). Tối đa 5 nháp chờ.
-- Bảng chỉ đọc qua hàm. Không đi vào phân bổ (CLAUDE.md rule 2).

create table if not exists public.club_officer (
  club_id       uuid not null references public.club (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  vai_tro       text not null check (vai_tro in ('truong', 'pho')),
  created_by    uuid,
  created_at    timestamptz not null default clock_timestamp(),
  het_luc       timestamptz,     -- null = đang giữ vai trò; dòng đã hết vẫn còn để hồ sơ tham gia (QL5) không mất vai trò
  primary key (club_id, membership_id)
);
create unique index if not exists club_officer_mot_truong on public.club_officer (club_id) where vai_tro = 'truong' and het_luc is null;
create index if not exists club_officer_ms_idx on public.club_officer (membership_id);

create table if not exists public.club_notice_draft (
  id            uuid primary key default gen_random_uuid(),
  club_id       uuid not null references public.club (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  tieu_de       text not null check (char_length(btrim(tieu_de)) between 1 and 120),
  noi_dung      text not null check (char_length(btrim(noi_dung)) between 1 and 2000),
  created_at    timestamptz not null default clock_timestamp()
);
create index if not exists club_notice_draft_club_idx on public.club_notice_draft (club_id, created_at);

alter table public.club_officer enable row level security;
alter table public.club_notice_draft enable row level security;
revoke all on public.club_officer, public.club_notice_draft from anonymous, authenticated;
grant all on public.club_officer, public.club_notice_draft to service_role;
select app.gan_chan_chi_doc('public.club_officer');
select app.gan_chan_chi_doc('public.club_notice_draft');

alter table public.attendance_mark add column if not exists ho boolean not null default false;

create or replace function app.danh_dau_ho() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.ho := coalesce(current_setting('app.diem_danh_ho', true), '') = '1';
  return new;
end $$;
revoke all on function app.danh_dau_ho() from public;
drop trigger if exists attendance_mark_ho on public.attendance_mark;
create trigger attendance_mark_ho before insert or update on public.attendance_mark for each row execute function app.danh_dau_ho();

-- Tên hiển thị của một học sinh (hồ sơ tài khoản, không có thì danh sách trường).
create or replace function app.ten_hs(p_ms uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), '')
    from public.membership m
    left join public.profile p on p.user_id = m.user_id
    left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
   where m.id = p_ms
   limit 1
$$;
revoke all on function app.ten_hs(uuid) from public;

-- membership (học sinh, đang hoạt động) của người gọi nếu họ là ban cán sự CÒN HIỆU LỰC của CLB; không thì null.
create or replace function app.ban_can_su_cua_toi(p_club uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select o.membership_id
    from public.club_officer o
    join public.membership m on m.id = o.membership_id and m.user_id = app.uid() and m.role = 'student' and m.status = 'active'
    join public.term t on t.id = o.term_id and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING')
   where o.club_id = p_club and o.het_luc is null
     and exists (select 1 from app.cho_hien_tai(o.term_id) h where h.membership_id = o.membership_id and h.club_id = p_club)
$$;
revoke all on function app.ban_can_su_cua_toi(uuid) from public;

-- ------------------------------------------------------------------ giáo viên / admin
create or replace function public.ban_can_su(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'ban', coalesce((
      select jsonb_agg(jsonb_build_object('membership_id', o.membership_id, 'ten', app.ten_hs(o.membership_id),
               'lop', coalesce(m.class_name, ''), 'vai_tro', o.vai_tro,
               'con_trong_clb', exists (select 1 from app.cho_hien_tai(o.term_id) h where h.membership_id = o.membership_id and h.club_id = p_club))
             order by o.vai_tro desc, m.class_name, o.membership_id)
        from public.club_officer o join public.membership m on m.id = o.membership_id
       where o.club_id = p_club and o.het_luc is null), '[]'::jsonb),
    'buoi_ho', coalesce((
      select jsonb_agg(distinct s.ngay)
        from public.attendance_mark k join public.attendance_session s on s.id = k.session_id
       where k.club_id = p_club and k.ho), '[]'::jsonb)));
end $$;

create or replace function public.dat_ban_can_su(p_club uuid, p_ms uuid, p_vai_tro text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_n integer;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  if p_vai_tro is not null and p_vai_tro not in ('truong', 'pho') then return app.loi_d6('du_lieu_sai'); end if;
  perform 1 from public.club where id = p_club for no key update;    -- tuần tự hoá giới hạn 1 trưởng / 2 phó
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_vai_tro is null then
    -- bỏ trong 7 ngày đầu coi là bổ nhiệm nhầm (xoá hẳn); lâu hơn thì chỉ kết thúc
    delete from public.club_officer where club_id = p_club and membership_id = p_ms and het_luc is null
       and created_at > clock_timestamp() - interval '7 days';
    get diagnostics v_n = row_count;
    if v_n = 0 then
      update public.club_officer set het_luc = clock_timestamp() where club_id = p_club and membership_id = p_ms and het_luc is null;
      get diagnostics v_n = row_count;
    end if;
    if v_n = 0 then return app.loi_d6('du_lieu_sai'); end if;
  else
    if not exists (select 1 from app.cho_hien_tai(t.id) h where h.membership_id = p_ms and h.club_id = p_club) then
      return app.loi_d6('khong_con_trong_clb');
    end if;
    if p_vai_tro = 'truong' and exists (select 1 from public.club_officer where club_id = p_club and vai_tro = 'truong' and membership_id <> p_ms and het_luc is null) then
      return app.loi_d6('da_co_truong_clb');
    end if;
    if p_vai_tro = 'pho' and (select count(*) from public.club_officer where club_id = p_club and vai_tro = 'pho' and membership_id <> p_ms and het_luc is null) >= 2 then
      return app.loi_d6('du_hai_pho');
    end if;
    insert into public.club_officer (club_id, term_id, membership_id, vai_tro, created_by)
    values (p_club, t.id, p_ms, p_vai_tro, v_uid)
    on conflict (club_id, membership_id) do update set vai_tro = excluded.vai_tro, created_by = excluded.created_by, het_luc = null,
      created_at = case when club_officer.het_luc is null then club_officer.created_at else excluded.created_at end;
    insert into public.notification (user_id, org_id, kind, payload)
    select m.user_id, t.org_id, 'ban_can_su', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name)
      from public.membership m where m.id = p_ms and m.user_id is not null;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'dat_ban_can_su', 'club', p_club, jsonb_build_object('membership_id', p_ms, 'vai_tro', p_vai_tro));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('vai_tro', p_vai_tro));
end $$;

create or replace function public.nhap_thong_bao(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'tieu_de', d.tieu_de, 'noi_dung', d.noi_dung,
             'tac_gia', app.ten_hs(d.membership_id), 'created_at', d.created_at) order by d.created_at, d.id)
      from public.club_notice_draft d where d.club_id = p_club), '[]'::jsonb));
end $$;

-- Giáo viên / admin: gửi (sau khi sửa lời nếu muốn) hoặc bỏ. Tác giả chỉ được rút nháp của mình.
create or replace function public.duyet_nhap_thong_bao(p_id uuid, p_gui boolean, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  d public.club_notice_draft;
  v_gv boolean;
  r jsonb;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into d from public.club_notice_draft where id = p_id for update;
  if d.id is null then return app.loi_d6('khong_du_quyen'); end if;
  v_gv := app.duoc_diem_danh(d.club_id);
  if not v_gv and (coalesce(p_gui, true) or app.ban_can_su_cua_toi(d.club_id) is distinct from d.membership_id) then
    return app.loi_d6('khong_du_quyen');
  end if;
  if p_gui then
    r := public.dang_thong_bao_clb(d.club_id, p_tieu_de, p_noi_dung);
    if not (r ->> 'ok')::boolean then return r; end if;
  end if;
  delete from public.club_notice_draft where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (d.org_id, v_uid, 'duyet_nhap_thong_bao', 'club', d.club_id, jsonb_build_object('nhap_id', p_id, 'gui', p_gui));
  return coalesce(r, jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id)));
end $$;

-- ------------------------------------------------------------------ học sinh trong ban cán sự
create or replace function public.viec_ban_can_su(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null then return app.loi_d6('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('club_id', c.id, 'club_name', c.name, 'term_name', t.name, 'vai_tro', o.vai_tro) order by t.created_at desc, c.name)
      from public.club_officer o
      join public.club c on c.id = o.club_id
      join public.term t on t.id = o.term_id and t.org_id = p_org
     where app.ban_can_su_cua_toi(o.club_id) = o.membership_id), '[]'::jsonb));
end $$;

create or replace function public.ban_can_su_clb(p_club uuid, p_ngay date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ms uuid;
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_ngay date;
  v_sess uuid;
  v_gv boolean;
begin
  if app.uid() is null then return app.loi_d6('khong_dang_nhap'); end if;
  v_ms := app.ban_can_su_cua_toi(p_club);
  if v_ms is null then return app.loi_d6('khong_du_quyen'); end if;
  select * into c from public.club where id = p_club;
  select * into t from public.term where id = c.term_id;
  v_ngay := case when p_ngay between v_hom_nay - 7 and v_hom_nay then p_ngay else v_hom_nay end;
  select s.id into v_sess from public.attendance_session s where s.club_id = p_club and s.ngay = v_ngay;
  v_gv := exists (select 1 from public.attendance_mark k where k.session_id = v_sess and not k.ho);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'clb', jsonb_build_object('id', c.id, 'name', c.name), 'term_name', t.name,
    'hom_nay', v_hom_nay, 'ngay', v_ngay, 'gv_da_ghi', v_gv,
    'hoc_sinh', case when v_gv then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('membership_id', h.membership_id, 'ten', app.ten_hs(h.membership_id),
               'lop', coalesce(m.class_name, ''),
               'trang_thai', (select k.trang_thai from public.attendance_mark k where k.session_id = v_sess and k.membership_id = h.membership_id))
             order by m.class_name, app.ten_hs(h.membership_id), h.membership_id)
        from app.cho_hien_tai(t.id) h join public.membership m on m.id = h.membership_id
       where h.club_id = p_club), '[]'::jsonb) end,
    'nhap', coalesce((
      select jsonb_agg(jsonb_build_object('id', d.id, 'tieu_de', d.tieu_de, 'noi_dung', d.noi_dung, 'created_at', d.created_at) order by d.created_at, d.id)
        from public.club_notice_draft d where d.club_id = p_club and d.membership_id = v_ms), '[]'::jsonb)));
end $$;

create or replace function public.diem_danh_ho(p_club uuid, p_ngay date, p_marks jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_sess uuid;
  e jsonb;
  v_ms uuid;
  v_tt text;
  v_cu text;
  v_n integer := 0;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  if app.ban_can_su_cua_toi(p_club) is null then return app.loi_d6('khong_du_quyen'); end if;
  select * into c from public.club where id = p_club;
  select * into t from public.term where id = c.term_id;
  if p_ngay is null or p_ngay not between v_hom_nay - 7 and v_hom_nay then return app.loi_d6('ngay_diem_danh_sai'); end if;
  if jsonb_typeof(p_marks) is distinct from 'array' or jsonb_array_length(p_marks) = 0 or jsonb_array_length(p_marks) > 500 then
    return app.loi_d6('du_lieu_sai');
  end if;
  insert into public.attendance_session (term_id, club_id, ngay, created_by) values (t.id, p_club, p_ngay, v_uid)
  on conflict (club_id, ngay) do update set ngay = excluded.ngay
  returning id into v_sess;
  if exists (select 1 from public.attendance_mark k where k.session_id = v_sess and not k.ho) then
    return app.loi_d6('giao_vien_da_ghi');
  end if;
  perform set_config('app.diem_danh_ho', '1', true);
  for e in select * from jsonb_array_elements(p_marks) loop
    begin
      v_ms := (e ->> 'membership_id')::uuid;
    exception when others then
      raise exception using errcode = 'P0001', message = 'du_lieu_sai';
    end;
    v_tt := e ->> 'trang_thai';
    if v_tt is null or v_tt not in ('co_mat', 'vang', 'vang_phep')
       or not exists (select 1 from app.cho_hien_tai(t.id) h where h.membership_id = v_ms and h.club_id = p_club) then
      raise exception using errcode = 'P0001', message = 'du_lieu_sai';
    end if;
    select trang_thai into v_cu from public.attendance_mark where session_id = v_sess and membership_id = v_ms;
    insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai, set_by)
    values (v_sess, t.id, p_club, v_ms, v_tt, v_uid)
    on conflict (session_id, membership_id) do update set trang_thai = excluded.trang_thai, set_by = excluded.set_by, at = clock_timestamp();
    if v_tt = 'vang' and v_cu is distinct from 'vang' then
      insert into public.notification (user_id, org_id, kind, payload)
      select m.user_id, t.org_id, 'vang_canh_bao',
             jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'session_id', v_sess,
                                'vang_gan_day', app.vang_gan_day(p_club, v_ms))
        from public.membership m where m.id = v_ms and m.user_id is not null
         and not exists (select 1 from public.notification x
                          where x.user_id = m.user_id and x.kind = 'vang_canh_bao' and x.payload ->> 'session_id' = v_sess::text);
    end if;
    v_n := v_n + 1;
    v_cu := null;
  end loop;
  perform set_config('app.diem_danh_ho', '', true);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'diem_danh_ho', 'club', p_club, jsonb_build_object('ngay', p_ngay, 'so_em', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('session_id', v_sess, 'so_em', v_n));
exception when sqlstate 'P0001' then
  if sqlerrm = 'du_lieu_sai' then return app.loi_d6('du_lieu_sai'); end if;
  raise;
end $$;

-- Giáo viên / admin xoá một buổi CHỈ do ban cán sự ghi (ghi nhầm ngày không sinh hoạt).
create or replace function public.xoa_buoi_ho(p_club uuid, p_ngay date) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_sess uuid;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  select s.id into v_sess from public.attendance_session s where s.club_id = p_club and s.ngay = p_ngay for update;
  if v_sess is null then return app.loi_d6('du_lieu_sai'); end if;
  if exists (select 1 from public.attendance_mark k where k.session_id = v_sess and not k.ho) then
    return app.loi_d6('giao_vien_da_ghi');
  end if;
  delete from public.attendance_session where id = v_sess;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (t.org_id, v_uid, 'xoa_buoi_ho', 'club', p_club, jsonb_build_object('ngay', p_ngay));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('ngay', p_ngay));
end $$;

create or replace function public.gui_nhap_thong_bao(p_club uuid, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_ms uuid;
  c public.club;
  t public.term;
  v_td text := btrim(coalesce(p_tieu_de, ''));
  v_nd text := btrim(coalesce(p_noi_dung, ''));
  v_id uuid;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  v_ms := app.ban_can_su_cua_toi(p_club);
  if v_ms is null then return app.loi_d6('khong_du_quyen'); end if;
  if char_length(v_td) not between 1 and 120 or char_length(v_nd) not between 1 and 2000 then
    return app.loi_d6('thong_bao_sai_do_dai', jsonb_build_object('td', 120, 'nd', 2000));
  end if;
  select * into c from public.club where id = p_club for no key update;
  select * into t from public.term where id = c.term_id;
  if (select count(*) from public.club_notice_draft d where d.club_id = p_club) >= 5 then
    return app.loi_d6('qua_nhieu_nhap', jsonb_build_object('toi_da', 5));
  end if;
  insert into public.club_notice_draft (club_id, term_id, org_id, membership_id, tieu_de, noi_dung)
  values (p_club, t.id, t.org_id, v_ms, v_td, v_nd) returning id into v_id;
  insert into public.notification (user_id, org_id, kind, payload)
  select s.user_id, t.org_id, 'nhap_thong_bao_clb',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'club_id', c.id)
    from public.club_staff s where s.club_id = p_club;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'gui_nhap_thong_bao', 'club', p_club, jsonb_build_object('nhap_id', v_id));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id));
end $$;

revoke all on function public.ban_can_su(uuid), public.dat_ban_can_su(uuid, uuid, text), public.nhap_thong_bao(uuid),
  public.duyet_nhap_thong_bao(uuid, boolean, text, text), public.viec_ban_can_su(uuid), public.ban_can_su_clb(uuid, date),
  public.diem_danh_ho(uuid, date, jsonb), public.gui_nhap_thong_bao(uuid, text, text), public.xoa_buoi_ho(uuid, date) from public, anonymous, authenticated;
grant execute on function public.ban_can_su(uuid), public.dat_ban_can_su(uuid, uuid, text), public.nhap_thong_bao(uuid),
  public.duyet_nhap_thong_bao(uuid, boolean, text, text), public.viec_ban_can_su(uuid), public.ban_can_su_clb(uuid, date),
  public.diem_danh_ho(uuid, date, jsonb), public.gui_nhap_thong_bao(uuid, text, text), public.xoa_buoi_ho(uuid, date) to authenticated, service_role;
