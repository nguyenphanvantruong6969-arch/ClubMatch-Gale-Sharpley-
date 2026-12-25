-- BN1: giáo viên báo nghỉ một buổi hoặc đổi phòng bằng MỘT bước; cả câu lạc bộ nhận tin, lịch và trang học sinh bỏ qua buổi nghỉ.
--
--  club_buoi_nghi       mỗi (CLB, ngày) nghỉ một dòng, kèm lý do (học sinh đọc được). Chỉ đọc qua hàm.
--  public.bao_nghi_buoi(club, ngay, ly_do, tieu_de, noi_dung)   giáo viên CLB / admin; hôm nay .. 120 ngày tới.
--  public.mo_lai_buoi(club, ngay, tieu_de, noi_dung)           sinh hoạt lại; ngày đã qua thì mở lại nhưng không gửi tin.
--  public.bao_doi_phong(club, ngay, dia_diem, tieu_de, noi_dung)  chỉ đổi phòng, giữ nội dung và thời lượng đã ghi.
--  Thay đổi và thông báo câu lạc bộ (dang_thong_bao_clb) là MỘT giao dịch; bấm hai lần chỉ gửi một lần.
--  Buổi đã nghỉ không điểm danh được (trigger, kể cả ban cán sự) nên không bao giờ tính là vắng.
--  lich_cua_toi trả thêm `nghi`; nhat_ky_buoi thêm `nghi`, `so_nhan`, `lich`. diem_danh, diem_danh_ho trả mã lỗi `buoi_da_nghi`.
-- Không có gì ở đây đi vào phân bổ, điểm, cờ hay Sổ nhập (CLAUDE.md rule 2).

create table if not exists public.club_buoi_nghi (
  term_id    uuid not null references public.term (id) on delete cascade,
  club_id    uuid not null references public.club (id) on delete cascade,
  ngay       date not null,
  ly_do      text not null default '' check (char_length(ly_do) <= 200),
  created_by uuid,
  created_at timestamptz not null default clock_timestamp(),
  primary key (club_id, ngay)
);
alter table public.club_buoi_nghi enable row level security;
revoke all on public.club_buoi_nghi from anonymous, authenticated;
grant all on public.club_buoi_nghi to service_role;
select app.gan_chan_chi_doc('public.club_buoi_nghi');

-- Chặn điểm danh ngày đã nghỉ. Khoá CLB (for share) để xếp hàng với bao_nghi_buoi (for no key update).
create or replace function app.chan_buoi_nghi() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.club where id = new.club_id for share;
  if exists (select 1 from public.club_buoi_nghi n where n.club_id = new.club_id and n.ngay = new.ngay) then
    raise exception using errcode = 'P0001', message = 'buoi_da_nghi';
  end if;
  return new;
end $$;
revoke all on function app.chan_buoi_nghi() from public;
drop trigger if exists attendance_session_chan_buoi_nghi on public.attendance_session;
create trigger attendance_session_chan_buoi_nghi before insert on public.attendance_session
  for each row execute function app.chan_buoi_nghi();

-- ------------------------------------------------------------------ ghi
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

revoke all on function public.bao_nghi_buoi(uuid, date, text, text, text), public.mo_lai_buoi(uuid, date, text, text),
  public.bao_doi_phong(uuid, date, text, text, text) from public, anonymous, authenticated;
grant execute on function public.bao_nghi_buoi(uuid, date, text, text, text), public.mo_lai_buoi(uuid, date, text, text),
  public.bao_doi_phong(uuid, date, text, text, text) to authenticated, service_role;

-- ------------------------------------------------------------------ điểm danh (giữ nguyên, chỉ thêm mã lỗi buoi_da_nghi)
create or replace function public.diem_danh(p_club uuid, p_ngay date, p_marks jsonb) returns jsonb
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
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay > v_hom_nay or p_ngay < v_hom_nay - 120 then return app.loi_d6('ngay_diem_danh_sai'); end if;
  if jsonb_typeof(p_marks) is distinct from 'array' or jsonb_array_length(p_marks) = 0 or jsonb_array_length(p_marks) > 500 then
    return app.loi_d6('du_lieu_sai');
  end if;
  insert into public.attendance_session (term_id, club_id, ngay, created_by) values (t.id, p_club, p_ngay, v_uid)
  on conflict (club_id, ngay) do update set ngay = excluded.ngay
  returning id into v_sess;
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
        from public.membership m where m.id = v_ms and m.user_id is not null;
    end if;
    v_n := v_n + 1;
    v_cu := null;
  end loop;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'diem_danh', 'club', p_club, jsonb_build_object('ngay', p_ngay, 'so_em', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('session_id', v_sess, 'so_em', v_n));
exception when sqlstate 'P0001' then
  if sqlerrm in ('du_lieu_sai', 'buoi_da_nghi') then return app.loi_d6(sqlerrm); end if;
  raise;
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
  if sqlerrm in ('du_lieu_sai', 'buoi_da_nghi') then return app.loi_d6(sqlerrm); end if;
  raise;
end $$;

-- ------------------------------------------------------------------ đọc (giữ nguyên, chỉ thêm `nghi`)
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
      select jsonb_agg(jsonb_build_object('ngay', n.ngay, 'ly_do', n.ly_do) order by n.ngay)
        from public.club_buoi_nghi n where n.club_id = p_club), '[]'::jsonb),
    'so_nhan', (select count(distinct m.user_id) from app.cho_hien_tai(c.term_id) h
                  join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active' and m.user_id is not null
                 where h.club_id = p_club),
    'lich', (select jsonb_build_object('tu', tc.tu, 'den', tc.den, 'thu', dt.thu, 'ket_thuc', to_char(dt.ket_thuc, 'HH24:MI'))
               from public.term_calendar tc join public.day_time dt on dt.day_id = c.day_id where tc.term_id = c.term_id)));
end $$;
