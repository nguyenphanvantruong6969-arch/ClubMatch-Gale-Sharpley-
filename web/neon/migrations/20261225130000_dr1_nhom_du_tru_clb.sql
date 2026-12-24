-- DR1: noi nhom du tru voi MOT cau lac bo de bo xep cho (FA-DAA) giu cho cho thanh vien nhom.
--   * reserve_group.club_id (tuy chon): nhom chua gan CLB khong giu cho nao (nhu truoc).
--   * Chi CLB cung hoc ky, khong phai CLB Tu do. Xoa CLB chi go lien ket. Ghi van theo RLS san co (quan tri, den het
--     Xem nhu cau) va van ghi nhat ky (reserve_group_audit).
--   * app.dau_van_tay_xep: them cac cap (CLB, thanh vien) da lien ket, de doi nhom sau lan xep thu thi phai xep lai.
-- Chi them, chay lai nhieu lan an toan. Do uu tien chi lay tu viec quan tri them thanh vien, khong tu hang nguyen vong.

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'club_id_term_uq' and conrelid = 'public.club'::regclass) then
    alter table public.club add constraint club_id_term_uq unique (id, term_id);
  end if;
end $$;

alter table public.reserve_group add column if not exists club_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reserve_group_club_fk' and conrelid = 'public.reserve_group'::regclass) then
    alter table public.reserve_group add constraint reserve_group_club_fk
      foreign key (club_id, term_id) references public.club (id, term_id) on delete set null (club_id);
  end if;
end $$;
create index if not exists reserve_group_club_idx on public.reserve_group (club_id) where club_id is not null;

create or replace function public.guard_reserve_group_club() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.club_id is not null and not exists (
       select 1 from public.club c where c.id = new.club_id and c.term_id = new.term_id and c.type <> 'FREE') then
    raise exception 'reserve_group: the club must belong to the same term and must not be FREE' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.guard_reserve_group_club() from public, anonymous, authenticated;

drop trigger if exists reserve_group_clb_guard on public.reserve_group;
create trigger reserve_group_clb_guard before insert or update of club_id on public.reserve_group
  for each row execute function public.guard_reserve_group_club();

grant update (club_id) on public.reserve_group to authenticated;

-- ------------------------------------------------------------------ dau van tay (than ham C1, them mot dong cuoi)
create or replace function app.dau_van_tay_xep(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(d.id, d.label, d.weekday)::text as x from public.session_day d where d.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.id, c.day_id, c.name, c.type, c.capacity, c.room_capacity, c.min_members, c.max_groups, c.approved,
                  c.setup_answers)::text as x
       from public.club c where c.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(m.id, m.student_code, m.class_name)::text as x
       from public.membership m join public.term t on t.org_id = m.org_id
       where t.id = p_term and m.role = 'student' and m.status = 'active') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(r.id, r.membership_id)::text as x
       from public.registration r where r.term_id = p_term and r.status = 'submitted') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.registration_id, p.day_id, p.club_id, p.rank)::text as x
       from public.preference p join public.registration r on r.id = p.registration_id and r.status = 'submitted'
       where p.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(h.registration_id, h.club_id, h.medal, h.is_default)::text as x
       from public.medal h join public.registration r on r.id = h.registration_id and r.status = 'submitted'
       where h.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(ch.id, ch.club_id, ch.pass_mark)::text as x
       from public.challenge ch join public.club c on c.id = ch.club_id
       where c.term_id = p_term and c.type = 'SELECTIVE') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(sc.challenge_id, sc.membership_id, sc.final_score)::text as x
       from public.score sc join public.challenge ch on ch.id = sc.challenge_id join public.club c on c.id = ch.club_id
       where c.term_id = p_term and c.type = 'SELECTIVE') k),
    -- DR1: cap (CLB, hoc sinh) cua nhom du tru DA lien ket. KHONG coalesce: chua co cap nao thi concat_ws bo qua ca dong,
    -- nen dau van tay y het truoc DR1 (lan xep da luu van cong bo duoc).
    (select string_agg(x, ';' order by x) from (
       select distinct row(g.club_id, rm.membership_id)::text as x
       from public.reserve_group g join public.reserve_member rm on rm.group_id = g.id
       where g.term_id = p_term and g.club_id is not null) k)
  ), 'UTF8')), 'hex')
$$;
revoke all on function app.dau_van_tay_xep(uuid) from public;

-- ------------------------------------------------------------------ kiem_tra_chuyen (than ham LT4, ban moi nhat; them khoi DR1)
-- chuyen_giai_doan goi ham nay nen khong phai dinh nghia lai.
CREATE OR REPLACE FUNCTION public.kiem_tra_chuyen(p_term uuid, p_to text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t        public.term%rowtype;
  v_status text;
  errs     jsonb := '[]'::jsonb;
  k        text;
  n_hs     integer;
  n_days   integer;
  n_clubs  integer;
  gio      integer;
  r        record;
  suc      numeric;
  v_chua_ky boolean := false;
begin
  select * into t from public.term where id = p_term;
  if not found or not (app.pa_mo_khoa(t.org_id) or public.has_role(t.org_id, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select status into v_status from public.organization where id = t.org_id;
  if v_status <> 'active' and not app.pa_mo_khoa(t.org_id) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'truong_chua_hoat_dong', 'params', '{}'::jsonb)));
  end if;

  if p_to is null or not exists (
      select 1 from (values ('SETUP', 'PRECHECK'), ('PRECHECK', 'OPEN'), ('PRECHECK', 'SETUP'), ('OPEN', 'CLOSED'),
                            ('CLOSED', 'DEMAND_REVIEW'), ('DEMAND_REVIEW', 'ALLOCATED'), ('ALLOCATED', 'PUBLISHED'),
                            ('PUBLISHED', 'APPEAL'), ('APPEAL', 'MONITORING'), ('MONITORING', 'ARCHIVED')) v (a, b)
      where v.a = t.phase and v.b = p_to) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(
      jsonb_build_object('code', 'chuyen_khong_hop_le', 'params', jsonb_build_object('tu', t.phase, 'den', coalesce(p_to, '')))));
  end if;

  k := t.phase || '>' || p_to;
  gio := floor(extract(epoch from now() - t.phase_changed_at) / 3600)::integer;

  if k = 'SETUP>PRECHECK' then
    select count(*) into n_days from public.session_day where term_id = t.id;
    select count(*) into n_clubs from public.club where term_id = t.id;
    if n_days < 1 then errs := errs || jsonb_build_object('code', 'chua_co_ngay', 'params', '{}'::jsonb); end if;
    if n_clubs < 1 then errs := errs || jsonb_build_object('code', 'chua_co_clb', 'params', '{}'::jsonb); end if;

  elsif k = 'PRECHECK>OPEN' then
    -- A5: truong phai ghi nhan da ky thoa thuan du lieu truoc khi mo cong cho hoc sinh (loi dat CUOI danh sach).
    select o.data_consent_signed_at is null into v_chua_ky from public.organization o where o.id = t.org_id;
    select count(*) into n_hs from public.membership m
      where m.org_id = t.org_id and m.role = 'student' and m.status = 'active';
    for r in select d.id, d.label from public.session_day d where d.term_id = t.id order by d.label loop
      if not exists (select 1 from public.club c where c.day_id = r.id and c.type = 'FREE') then
        errs := errs || jsonb_build_object('code', 'ngay_thieu_clb_tu_do', 'params', jsonb_build_object('ngay', r.label));
      end if;
      if exists (select 1 from public.club c where c.day_id = r.id and c.type = 'FREE' and c.max_groups is null) then
        suc := null;                                         -- vo han
      else
        select coalesce(sum(case when c.type = 'FREE' then coalesce(c.room_capacity, 0) * c.max_groups
                                 else c.capacity end), 0) into suc
          from public.club c where c.day_id = r.id;
      end if;
      if suc is not null and suc < n_hs then
        errs := errs || jsonb_build_object('code', 'ngay_thieu_suc_chua',
          'params', jsonb_build_object('ngay', r.label, 'suc_chua', suc, 'can', n_hs));
      end if;
      for k in select case when not c.approved then 'tuyen_chon_chua_duyet'
                           when not (coalesce(c.setup_answers ->> 'diem_san', '') ~ '^(10|[0-9])$'
                                     and coalesce(c.setup_answers ->> 'loai_thu_thach', '') in ('TRAC_NGHIEM', 'VIDEO', 'ANH'))
                                then 'tuyen_chon_thieu_thu_thach' end
               from public.club c where c.day_id = r.id and c.type = 'SELECTIVE' loop
        if k is not null then
          errs := errs || jsonb_build_object('code', k, 'params', jsonb_build_object('ngay', r.label));
        end if;
      end loop;
    end loop;

  elsif k = 'OPEN>CLOSED' then
    if gio < 120 then errs := errs || jsonb_build_object('code', 'cong_mo_chua_du_5_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  elsif k = 'DEMAND_REVIEW>ALLOCATED' then
    if gio < 48 then errs := errs || jsonb_build_object('code', 'demand_review_chua_du_48_gio', 'params', jsonb_build_object('gio', gio)); end if;
    -- DR1: ALLOCATED khoa nhom du tru va chi tieu, khong quay lai duoc. So em duoc giu cho VA da nop phieu chon CLB do
    -- khong duoc vuot chi tieu, neu khong dong co dung o moi lan xep. CLB Tuyen chon dem ca em chua co diem.
    for r in select c.name, c.capacity, count(distinct m.id) as n
               from public.reserve_group g
               join public.club c on c.id = g.club_id and c.type <> 'FREE'
               join public.reserve_member rm on rm.group_id = g.id
               join public.membership m on m.id = rm.membership_id and m.role = 'student' and m.status = 'active'
              where g.term_id = t.id
                and exists (select 1 from public.preference p
                              join public.registration rg on rg.id = p.registration_id and rg.status = 'submitted'
                             where p.club_id = c.id and rg.membership_id = m.id)
              group by c.id, c.name, c.capacity
             having count(distinct m.id) > c.capacity
              order by c.name loop
      errs := errs || jsonb_build_object('code', 'giu_cho_vuot_cho',
        'params', jsonb_build_object('clb', r.name, 'n', r.n, 'suc_chua', r.capacity));
    end loop;
    -- het DR1
  elsif k = 'ALLOCATED>PUBLISHED' then
    if t.allocation_done_at is null then errs := errs || jsonb_build_object('code', 'chua_co_lan_xep', 'params', '{}'::jsonb); end if;
  elsif k = 'APPEAL>MONITORING' then
    if gio < 72 then errs := errs || jsonb_build_object('code', 'khieu_nai_chua_du_3_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  end if;

  if coalesce(v_chua_ky, false) then
    errs := errs || jsonb_build_object('code', 'chua_ky_thoa_thuan_du_lieu', 'params', '{}'::jsonb);
  end if;

  if jsonb_array_length(errs) > 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', errs);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('phase', p_to, 'warnings', '[]'::jsonb), 'errors', '[]'::jsonb);
end $function$;
