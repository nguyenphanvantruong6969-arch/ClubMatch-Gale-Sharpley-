-- C6: lời mời từ danh sách chờ, 48 giờ để nhận hoặc từ chối.
--
--  placement_change     mỗi thay đổi chỗ sau khi công bố (nhận lời mời -> CLB mới; trả chỗ -> không còn chỗ). Lần xếp đã
--                       chọn không bao giờ bị sửa; chỗ hiện tại = thay đổi mới nhất, nếu không có thì kết quả của lần xếp.
--  seat_offer           lời mời vào một CLB cho một em đang ở danh sách chờ CLB đó: cho -> nhan | tu_choi | het_han | huy.
--                       Hết hạn sau 48 giờ. Mỗi em nhận tối đa một lời mời cho mỗi CLB, và một lời mời đang mở mỗi buổi.
--  app.cho_hien_tai(term)        chỗ hiện tại của mọi em (membership, buổi, CLB, hạng nguyện vọng).
--  app.moi_cho_trong(club)       còn chỗ (sức chứa - đang giữ - lời mời đang mở) thì mời em kế tiếp theo vị trí danh sách chờ
--                                của lần xếp đã chọn, chỉ khi CLB đó đứng trước chỗ hiện tại của em trong nguyện vọng.
--  app.het_han_loi_moi(term)     lời mời quá 48 giờ -> het_han, rồi mời em kế tiếp. Gọi đầu mỗi hàm C6 và từ cron.
--  public.tra_loi_loi_moi(offer, nhan)   học sinh nhận / từ chối (trong 48 giờ). Nhận thì chỗ cũ được mời cho em khác.
--  public.tra_cho(term, day)             học sinh trả chỗ của mình ở một buổi (chỗ được mời cho em kế tiếp).
--  public.moi_tiep_theo(club)            admin: mời ngay nếu còn chỗ (ví dụ sau khi tăng sức chứa).
--  public.tong_quan_cho(term)            admin: mỗi CLB có giới hạn: sức chứa, đang giữ, lời mời mở, còn trong danh sách chờ.
--  public.quet_loi_moi()                 chỉ service_role (cron): hết hạn + mời lại cho mọi học kỳ đang mở.
--  public.danh_sach_xep(term)            (C5) nay dùng chỗ hiện tại thay cho kết quả gốc.
-- Chỉ trong giai đoạn PUBLISHED, APPEAL, MONITORING; không khi chỉ đọc. Mọi thay đổi ghi audit_log; học sinh được báo.

create table if not exists public.placement_change (
  id            bigint generated always as identity primary key,
  term_id       uuid not null references public.term (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  day_id        uuid not null references public.session_day (id) on delete cascade,
  club_id       uuid references public.club (id) on delete set null,
  rank          integer,
  ly_do         text not null check (ly_do in ('nhan_loi_moi', 'tra_cho')),
  offer_id      uuid,
  at            timestamptz not null default clock_timestamp()
);
create index if not exists placement_change_idx on public.placement_change (term_id, membership_id, day_id, id desc);

create table if not exists public.seat_offer (
  id            uuid primary key default gen_random_uuid(),
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  club_id       uuid not null references public.club (id) on delete cascade,
  day_id        uuid not null references public.session_day (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  rank          integer,
  waitlist_pos  integer,
  trang_thai    text not null default 'cho' check (trang_thai in ('cho', 'nhan', 'tu_choi', 'het_han', 'huy')),
  created_at    timestamptz not null default clock_timestamp(),
  het_luc       timestamptz not null,
  tra_loi_luc   timestamptz,
  unique (membership_id, club_id)
);
create unique index if not exists seat_offer_mo_uq on public.seat_offer (membership_id, day_id) where trang_thai = 'cho';
create index if not exists seat_offer_clb_idx on public.seat_offer (club_id, trang_thai);
create index if not exists seat_offer_term_idx on public.seat_offer (term_id, trang_thai, het_luc);

alter table public.placement_change enable row level security;
alter table public.seat_offer enable row level security;
drop policy if exists placement_change_select on public.placement_change;
create policy placement_change_select on public.placement_change for select to authenticated
  using (public.term_admin(term_id)
         or exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
drop policy if exists seat_offer_select on public.seat_offer;
create policy seat_offer_select on public.seat_offer for select to authenticated
  using (public.term_admin(term_id)
         or exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
revoke all on public.placement_change, public.seat_offer from anonymous, authenticated;
grant select on public.placement_change, public.seat_offer to authenticated;
grant all on public.placement_change, public.seat_offer to service_role;
select app.gan_chan_chi_doc('public.placement_change');
select app.gan_chan_chi_doc('public.seat_offer');

create or replace function app.loi_c6(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_c6(text, jsonb) from public;
grant execute on function app.loi_c6(text, jsonb) to authenticated, service_role;

-- ------------------------------------------------------------------ chỗ hiện tại
create or replace function app.cho_hien_tai(p_term uuid)
returns table (membership_id uuid, day_id uuid, club_id uuid, rank integer)
language sql stable security definer set search_path = ''
as $$
  select k.membership_id, k.day_id,
         coalesce(c.club_id, case when c.id is null then k.club_id end) as club_id,
         case when c.id is null then k.rank else c.rank end as rank
    from public.allocation_run r
    join public.allocation_result k on k.run_id = r.id
    left join lateral (
      select pc.id, pc.club_id, pc.rank from public.placement_change pc
       where pc.term_id = p_term and pc.membership_id = k.membership_id and pc.day_id = k.day_id
       order by pc.id desc limit 1) c on true
   where r.term_id = p_term and r.chosen_at is not null
$$;
revoke all on function app.cho_hien_tai(uuid) from public;
grant execute on function app.cho_hien_tai(uuid) to service_role;

-- ------------------------------------------------------------------ mời người kế tiếp khi còn chỗ
create or replace function app.moi_cho_trong(p_club uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
  v_run uuid;
  v_trong integer;
  v_moi integer := 0;
  e record;
begin
  select * into c from public.club where id = p_club for update;
  if c.id is null or c.capacity is null or c.type = 'FREE' then return 0; end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') or app.chi_doc_dang_bat() then return 0; end if;
  select id into v_run from public.allocation_run where term_id = t.id and chosen_at is not null;
  if v_run is null then return 0; end if;
  loop
    select c.capacity
           - (select count(*) from app.cho_hien_tai(t.id) h where h.club_id = p_club)
           - (select count(*) from public.seat_offer o where o.club_id = p_club and o.trang_thai = 'cho')
      into v_trong;
    exit when v_trong <= 0;
    select k.membership_id, (l ->> 'waitlist_pos')::integer as vt, nullif(l ->> 'rank', '')::integer as hang
      into e
      from public.allocation_result k
      cross join lateral jsonb_array_elements(k.lines) l
      join public.membership m on m.id = k.membership_id and m.role = 'student' and m.status = 'active'
      join app.cho_hien_tai(t.id) h on h.membership_id = k.membership_id and h.day_id = k.day_id
     where k.run_id = v_run and k.day_id = c.day_id
       and l ->> 'club_id' = p_club::text
       and jsonb_typeof(l -> 'waitlist_pos') = 'number'
       and h.club_id is distinct from p_club
       and (h.club_id is null or coalesce(h.rank, 1000000) > coalesce(nullif(l ->> 'rank', '')::integer, 1000000))
       and not exists (select 1 from public.seat_offer o where o.membership_id = k.membership_id and o.club_id = p_club)
       and not exists (select 1 from public.seat_offer o where o.membership_id = k.membership_id and o.day_id = c.day_id
                                                          and o.trang_thai = 'cho')
     order by (l ->> 'waitlist_pos')::integer, k.membership_id
     limit 1;
    exit when e.membership_id is null;
    insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, rank, waitlist_pos, het_luc)
    values (t.id, t.org_id, p_club, c.day_id, e.membership_id, e.hang, e.vt, clock_timestamp() + interval '48 hours');
    insert into public.notification (user_id, org_id, kind, payload)
    select m.user_id, t.org_id, 'moi_vao_clb',
           jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'het_luc', clock_timestamp() + interval '48 hours')
      from public.membership m where m.id = e.membership_id and m.user_id is not null;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (t.org_id, app.uid(), 'loi_moi_tao', 'club', p_club, jsonb_build_object('membership_id', e.membership_id, 'waitlist_pos', e.vt));
    v_moi := v_moi + 1;
    e := null;
  end loop;
  return v_moi;
end $$;
revoke all on function app.moi_cho_trong(uuid) from public;
grant execute on function app.moi_cho_trong(uuid) to service_role;

-- ------------------------------------------------------------------ hết hạn
create or replace function app.het_han_loi_moi(p_term uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_clb uuid;
  v_n integer := 0;
begin
  if app.chi_doc_dang_bat() then return 0; end if;
  for v_clb in
    with x as (
      update public.seat_offer set trang_thai = 'het_han', tra_loi_luc = clock_timestamp()
       where term_id = p_term and trang_thai = 'cho' and het_luc <= clock_timestamp()
      returning club_id)
    select distinct club_id from x
  loop
    v_n := v_n + 1;
    perform app.moi_cho_trong(v_clb);
  end loop;
  return v_n;
end $$;
revoke all on function app.het_han_loi_moi(uuid) from public;
grant execute on function app.het_han_loi_moi(uuid) to service_role;

-- ------------------------------------------------------------------ học sinh trả lời lời mời
create or replace function public.tra_loi_loi_moi(p_offer uuid, p_nhan boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  o public.seat_offer;
  v_cu uuid;
  v_phase text;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  select * into o from public.seat_offer where id = p_offer;
  if o.id is null or p_nhan is null
     or not exists (select 1 from public.membership m where m.id = o.membership_id and m.user_id = v_uid
                                                          and m.role = 'student' and m.status = 'active') then
    return app.loi_c6('khong_du_quyen');
  end if;
  perform app.het_han_loi_moi(o.term_id);
  select * into o from public.seat_offer where id = p_offer for update;
  select phase into v_phase from public.term where id = o.term_id;
  if o.trang_thai <> 'cho' or v_phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then
    return app.loi_c6('loi_moi_da_dong', jsonb_build_object('trang_thai', o.trang_thai));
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
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('id', o.id, 'trang_thai', case when p_nhan then 'nhan' else 'tu_choi' end));
end $$;

-- ------------------------------------------------------------------ học sinh trả chỗ
create or replace function public.tra_cho(p_term uuid, p_day uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_ms uuid;
  v_clb uuid;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  select * into t from public.term where id = p_term;
  select h.membership_id, h.club_id into v_ms, v_clb
    from app.cho_hien_tai(p_term) h join public.membership m on m.id = h.membership_id
   where h.day_id = p_day and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if t.id is null or v_ms is null then return app.loi_c6('khong_du_quyen'); end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_c6('sai_giai_doan_cho'); end if;
  if v_clb is null then return app.loi_c6('khong_co_cho_de_tra'); end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  values (p_term, v_ms, p_day, null, null, 'tra_cho');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (t.org_id, v_uid, 'tra_cho', 'club', v_clb, jsonb_build_object('membership_id', v_ms));
  perform app.het_han_loi_moi(p_term);
  perform app.moi_cho_trong(v_clb);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('club_id', v_clb));
end $$;

-- ------------------------------------------------------------------ admin
create or replace function public.moi_tiep_theo(p_club uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  v_phase text;
begin
  if app.uid() is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not public.term_admin(c.term_id) then return app.loi_c6('khong_du_quyen'); end if;
  select phase into v_phase from public.term where id = c.term_id;
  if v_phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_c6('sai_giai_doan_cho'); end if;
  perform app.het_han_loi_moi(c.term_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_moi', app.moi_cho_trong(p_club)));
end $$;

create or replace function public.tong_quan_cho(p_term uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_run uuid;
begin
  if app.uid() is null or not exists (select 1 from public.term where id = p_term) or not public.term_admin(p_term) then
    return app.loi_c6('khong_du_quyen');
  end if;
  perform app.het_han_loi_moi(p_term);
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'club_id', c.id, 'name', c.name, 'day_id', c.day_id, 'capacity', c.capacity,
             'dang_giu', (select count(*) from app.cho_hien_tai(p_term) h where h.club_id = c.id),
             'moi_mo', (select count(*) from public.seat_offer o where o.club_id = c.id and o.trang_thai = 'cho'),
             'da_nhan', (select count(*) from public.seat_offer o where o.club_id = c.id and o.trang_thai = 'nhan'),
             'cho_xep', (select count(*) from public.allocation_result k cross join lateral jsonb_array_elements(k.lines) l
                          where k.run_id = v_run and l ->> 'club_id' = c.id::text and jsonb_typeof(l -> 'waitlist_pos') = 'number'
                            and not exists (select 1 from public.seat_offer o where o.club_id = c.id and o.membership_id = k.membership_id)))
             order by c.name)
      from public.club c where c.term_id = p_term and c.capacity is not null and c.type <> 'FREE'), '[]'::jsonb));
end $$;

create or replace function public.quet_loi_moi() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_term uuid;
  v_n integer := 0;
begin
  for v_term in select id from public.term where phase in ('PUBLISHED', 'APPEAL', 'MONITORING') loop
    v_n := v_n + app.het_han_loi_moi(v_term);
  end loop;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('clb_het_han', v_n));
end $$;

revoke all on function public.tra_loi_loi_moi(uuid, boolean), public.tra_cho(uuid, uuid), public.moi_tiep_theo(uuid),
  public.tong_quan_cho(uuid), public.quet_loi_moi() from public, anonymous, authenticated;
grant execute on function public.tra_loi_loi_moi(uuid, boolean), public.tra_cho(uuid, uuid), public.moi_tiep_theo(uuid),
  public.tong_quan_cho(uuid) to authenticated, service_role;
grant execute on function public.quet_loi_moi() to service_role;

-- ------------------------------------------------------------------ C5 danh_sach_xep: dùng chỗ hiện tại (sau lời mời / trả chỗ)
create or replace function public.danh_sach_xep(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_run uuid;
  v_admin boolean;
  v_clb uuid[];
  v_lop text[];
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  v_admin := public.term_admin(p_term);
  if not v_admin then
    select coalesce(array_agg(s.club_id), '{}') into v_clb
      from public.club_staff s join public.club c on c.id = s.club_id
     where s.user_id = v_uid and c.term_id = p_term and public.has_role(t.org_id, array['club_staff']);
    if public.has_role(t.org_id, array['homeroom']) then
      select coalesce(array_agg(class_name), '{}') into v_lop
        from public.homeroom_class where org_id = t.org_id and user_id = v_uid;
    else
      v_lop := '{}';
    end if;
    if cardinality(v_clb) = 0 and cardinality(v_lop) = 0 then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    end if;
    if public.phase_rank(t.phase) < public.phase_rank('PUBLISHED') then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_cong_bo', 'params', '{}'::jsonb)));
    end if;
  end if;
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null;
  if v_run is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_chon_lan_xep', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    with hs as (
      select k.day_id, k.club_id,
             coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), '') as ten,
             coalesce(m.student_code, '') as ma,
             coalesce(m.class_name, '') as lop,
             dense_rank() over (order by m.id) as k
        from app.cho_hien_tai(p_term) k
        join public.membership m on m.id = k.membership_id
        left join public.profile p on p.user_id = m.user_id
        left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
       where true
         and (v_admin or k.club_id = any (v_clb) or m.class_name = any (v_lop))
    )
    select jsonb_build_object(
      'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
      'pham_vi', case when v_admin then 'admin' else 'giao_vien' end,
      'clb_phu_trach', case when v_admin then null else to_jsonb(v_clb) end,
      'lop_duoc_gan', case when v_admin then null else to_jsonb(v_lop) end,
      'buoi', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label) order by d.weekday nulls last, d.label)
                          from public.session_day d where d.term_id = p_term), '[]'::jsonb),
      'clb', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'day_id', c.day_id) order by c.name)
                         from public.club c where c.term_id = p_term
                          and (v_admin or c.id = any (v_clb) or exists (select 1 from hs where hs.club_id = c.id))), '[]'::jsonb),
      'hoc_sinh', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'day_id', day_id, 'club_id', club_id, 'ten', ten, 'ma', ma, 'lop', lop)
                                             order by lop, ten, ma) from hs), '[]'::jsonb))));
end $$;

revoke all on function public.danh_sach_xep(uuid) from public, anonymous, authenticated;
grant execute on function public.danh_sach_xep(uuid) to authenticated, service_role;
