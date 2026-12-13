-- D2: lịch sinh hoạt CLB tải về dạng .ics (Google Calendar, Apple Calendar, Outlook).
--
--  term_calendar   khoảng ngày CLB sinh hoạt của học kỳ (tu .. den), admin trường đặt.
--  day_time        mỗi buổi (session_day) sinh hoạt vào thứ mấy (thu: 1 = thứ Hai .. 7 = Chủ nhật, ghi rõ vì
--                  session_day.weekday chỉ là số tự do) và giờ bắt đầu / kết thúc; không có giờ thì lịch là sự kiện cả ngày.
--  public.dat_lich(term, tu, den, gio)   admin trường / platform admin; gio = [{day_id, thu, bat_dau 'HH:MM', ket_thuc 'HH:MM'}],
--                                        thu rỗng thì buổi đó không có trên lịch; giờ rỗng thì cả ngày. Ghi audit_log.
--  public.lich_hoc_ky(term)              admin: lịch đã đặt, kèm mọi buổi.
--  public.lich_cua_toi(term)             học sinh: các buổi em có CLB (chỗ hiện tại của C6); giáo viên CLB: CLB mình phụ
--                                        trách. Chỉ từ khi công bố (PUBLISHED trở đi). Web dựng tệp .ics từ đây.
-- Đọc bảng trực tiếp chỉ admin của học kỳ; học sinh / giáo viên đọc qua lich_cua_toi. Trigger chỉ đọc A6.

create table if not exists public.term_calendar (
  term_id    uuid primary key references public.term (id) on delete cascade,
  org_id     uuid not null references public.organization (id) on delete cascade,
  tu         date not null,
  den        date not null,
  updated_by uuid,
  updated_at timestamptz not null default clock_timestamp(),
  check (den >= tu and den - tu <= 366)
);

create table if not exists public.day_time (
  day_id   uuid primary key references public.session_day (id) on delete cascade,
  term_id  uuid not null references public.term (id) on delete cascade,
  thu      smallint not null check (thu between 1 and 7),
  bat_dau  time,
  ket_thuc time,
  check ((bat_dau is null and ket_thuc is null) or (bat_dau is not null and ket_thuc is not null and ket_thuc > bat_dau))
);
create index if not exists day_time_term_idx on public.day_time (term_id);

alter table public.term_calendar enable row level security;
alter table public.day_time enable row level security;
drop policy if exists term_calendar_select on public.term_calendar;
create policy term_calendar_select on public.term_calendar for select to authenticated using (public.term_admin(term_id));
drop policy if exists day_time_select on public.day_time;
create policy day_time_select on public.day_time for select to authenticated using (public.term_admin(term_id));
revoke all on public.term_calendar, public.day_time from anonymous, authenticated;
grant select on public.term_calendar, public.day_time to authenticated;
grant all on public.term_calendar, public.day_time to service_role;
select app.gan_chan_chi_doc('public.term_calendar');
select app.gan_chan_chi_doc('public.day_time');

create or replace function app.loi_d2(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_d2(text, jsonb) from public;
grant execute on function app.loi_d2(text, jsonb) to authenticated, service_role;

create or replace function public.dat_lich(p_term uuid, p_tu date, p_den date, p_gio jsonb default '[]'::jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  g jsonb;
  v_day uuid;
  v_bd time;
  v_kt time;
  v_thu integer;
  v_truoc jsonb;
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null or not public.term_admin(p_term) then return app.loi_d2('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d2('che_do_chi_doc'); end if;
  if p_tu is null or p_den is null or p_den < p_tu or p_den - p_tu > 366 then return app.loi_d2('ngay_lich_sai'); end if;
  if p_gio is null or jsonb_typeof(p_gio) <> 'array' or jsonb_array_length(p_gio) > 14 then return app.loi_d2('du_lieu_sai'); end if;
  select to_jsonb(c) into v_truoc from public.term_calendar c where c.term_id = p_term;
  begin
    for g in select * from jsonb_array_elements(p_gio) loop
      if jsonb_typeof(g) <> 'object' then raise exception using errcode = 'P0001', message = 'du_lieu_sai'; end if;
      if coalesce(g ->> 'day_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception using errcode = 'P0001', message = 'du_lieu_sai';
      end if;
      v_day := (g ->> 'day_id')::uuid;
      if v_day is null or not exists (select 1 from public.session_day s where s.id = v_day and s.term_id = p_term) then
        raise exception using errcode = 'P0001', message = 'du_lieu_sai';
      end if;
      if coalesce(btrim(g ->> 'thu'), '') = '' then
        delete from public.day_time where day_id = v_day;
        continue;
      end if;
      if (g ->> 'thu') !~ '^[1-7]$' then raise exception using errcode = 'P0001', message = 'du_lieu_sai'; end if;
      v_thu := (g ->> 'thu')::integer;
      v_bd := null;
      v_kt := null;
      if coalesce(btrim(g ->> 'bat_dau'), '') <> '' or coalesce(btrim(g ->> 'ket_thuc'), '') <> '' then
        if coalesce(g ->> 'bat_dau', '') !~ '^\d{2}:\d{2}$' or coalesce(g ->> 'ket_thuc', '') !~ '^\d{2}:\d{2}$' then
          raise exception using errcode = 'P0001', message = 'gio_sai';
        end if;
        v_bd := (g ->> 'bat_dau')::time;
        v_kt := (g ->> 'ket_thuc')::time;
        if v_kt <= v_bd then raise exception using errcode = 'P0001', message = 'gio_sai'; end if;
      end if;
      insert into public.day_time (day_id, term_id, thu, bat_dau, ket_thuc) values (v_day, p_term, v_thu, v_bd, v_kt)
      on conflict (day_id) do update set thu = excluded.thu, bat_dau = excluded.bat_dau, ket_thuc = excluded.ket_thuc;
    end loop;
  exception
    when sqlstate 'P0001' then return app.loi_d2(sqlerrm);
    when invalid_datetime_format or datetime_field_overflow or invalid_text_representation then return app.loi_d2('gio_sai');
  end;
  insert into public.term_calendar (term_id, org_id, tu, den, updated_by) values (p_term, t.org_id, p_tu, p_den, v_uid)
  on conflict (term_id) do update set tu = excluded.tu, den = excluded.den, updated_by = excluded.updated_by, updated_at = clock_timestamp();
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'lich_clb', 'term', p_term, v_truoc,
          jsonb_build_object('tu', p_tu, 'den', p_den, 'so_buoi', (select count(*) from public.day_time where term_id = p_term)));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('tu', p_tu, 'den', p_den));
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
                       where s.term_id = p_term), '[]'::jsonb)));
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
                                                         'club_id', cl.id, 'club_name', cl.name, 'vai', x.vai)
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

revoke all on function public.dat_lich(uuid, date, date, jsonb) from public, anonymous, authenticated;
revoke all on function public.lich_hoc_ky(uuid) from public, anonymous, authenticated;
revoke all on function public.lich_cua_toi(uuid) from public, anonymous, authenticated;
grant execute on function public.dat_lich(uuid, date, date, jsonb) to authenticated, service_role;
grant execute on function public.lich_hoc_ky(uuid) to authenticated, service_role;
grant execute on function public.lich_cua_toi(uuid) to authenticated, service_role;
