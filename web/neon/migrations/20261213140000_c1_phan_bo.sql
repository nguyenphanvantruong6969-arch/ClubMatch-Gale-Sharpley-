-- C1: xep CLB tren web. Xep thu bao nhieu lan cung duoc, so sanh cac lan, roi chon MOT lan de cong bo.
--   * public.term_lottery: hat giong boc tham cua hoc ky, may chu tu sinh o lan xep dau va KHOA (admin khong chon, khong doi):
--     moi lan xep cua hoc ky dung cung hat giong nen ket qua chi doi khi du lieu doi (bat bien "locked lottery").
--   * public.allocation_run: moi lan xep (thu) cua hoc ky, kem thong ke (% nguyen vong 1, so cho chua xep).
--   * public.allocation_result: ket qua tung hoc sinh x buoi cua mot lan xep, kem so boc tham, cau ly do, danh sach cho.
--   * Ghi chi qua ham CHI-DICH-VU (service_role): ket qua do dong co tinh, client khong sua duoc.
--     public.lay_hat_giong(term, user) va public.ghi_lan_xep(term, user, seed, hash, rows) kiem tra lai quyen admin,
--     giai doan, hat giong da khoa; ghi trong MOT giao dich (mot cau lenh ham).
--   * public.chon_lan_xep(run): admin chon lan xep MOI NHAT lam ket qua chinh thuc -> term.allocation_done_at (mo khoa
--     ALLOCATED -> PUBLISHED trong kiem_tra_chuyen). Tu PUBLISHED tro di khong doi duoc nua.
--   * Dau van tay du lieu dau vao (app.dau_van_tay_xep): moi lan xep luu dau van tay cua buoi, CLB, hoc sinh, phieu da nop,
--     nguyen vong, huy chuong, bai thi va diem LUC DONG CO DOC. chon_lan_xep tu choi (du_lieu_da_doi) neu du lieu da doi
--     sau lan xep do: admin phai xep lai truoc khi cong bo.
--   * Hoc sinh chi doc dong cua chinh minh, cua lan da chon, khi hoc ky tu PUBLISHED tro di (C2 dung).
-- Tra {ok, data, errors}. Bang moi gan trigger chi doc (A6); ham dich vu tu kiem tra che do chi doc.

create table if not exists public.term_lottery (
  term_id    uuid primary key references public.term (id) on delete cascade,
  org_id     uuid not null references public.organization (id) on delete cascade,
  seed       integer not null check (seed >= 0),
  locked_at  timestamptz not null default now()
);

create table if not exists public.allocation_run (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organization (id) on delete cascade,
  term_id     uuid not null references public.term (id) on delete cascade,
  seed        integer not null check (seed >= 0),
  input_hash  text not null check (input_hash ~ '^[0-9a-f]{64}$'),
  result_hash text not null check (result_hash ~ '^[0-9a-f]{64}$'),
  stats       jsonb not null default '{}'::jsonb,
  dau_van_tay text check (dau_van_tay is null or dau_van_tay ~ '^[0-9a-f]{64}$'),  -- null: khong ro du lieu -> khong cong bo duoc
  created_by  uuid,                         -- khong khoa ngoai: dau vet song sot khi xoa tai khoan
  created_at  timestamptz not null default clock_timestamp(),
  chosen_at   timestamptz
);
create index if not exists allocation_run_term_idx on public.allocation_run (term_id, created_at desc);
create unique index if not exists allocation_run_chon_uq on public.allocation_run (term_id) where chosen_at is not null;

create table if not exists public.allocation_result (
  run_id        uuid not null references public.allocation_run (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  day_id        uuid not null references public.session_day (id) on delete cascade,
  club_id       uuid references public.club (id) on delete set null,
  rank          integer check (rank is null or rank >= 1),
  tier          text check (tier is null or char_length(tier) <= 32),
  round_num     integer,
  lottery_no    integer,
  reason        text not null default '' check (char_length(reason) <= 600),
  lines         jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array'),
  primary key (run_id, membership_id, day_id)
);
create index if not exists allocation_result_hs_idx on public.allocation_result (membership_id, term_id);
create index if not exists allocation_result_clb_idx on public.allocation_result (run_id, club_id);

-- ------------------------------------------------------------------ ai doc duoc
-- Hoc sinh doc ket qua cua minh khi lan xep da duoc chon va hoc ky da cong bo.
create or replace function app.ket_qua_da_cong_bo(p_run uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.allocation_run r join public.term t on t.id = r.term_id
    where r.id = p_run and r.chosen_at is not null
      and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED'))
$$;
revoke all on function app.ket_qua_da_cong_bo(uuid) from public;
grant execute on function app.ket_qua_da_cong_bo(uuid) to authenticated, service_role;

alter table public.term_lottery enable row level security;
alter table public.allocation_run enable row level security;
alter table public.allocation_result enable row level security;

drop policy if exists term_lottery_select on public.term_lottery;
create policy term_lottery_select on public.term_lottery for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());

drop policy if exists allocation_run_select on public.allocation_run;
create policy allocation_run_select on public.allocation_run for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());

drop policy if exists allocation_result_select on public.allocation_result;
create policy allocation_result_select on public.allocation_result for select to authenticated
  using (
    public.term_admin(term_id)
    or (membership_id in (select m.id from public.membership m where m.user_id = (select app.uid()))
        and app.ket_qua_da_cong_bo(run_id)));

revoke all on public.term_lottery, public.allocation_run, public.allocation_result from anonymous, authenticated;
grant select on public.term_lottery, public.allocation_run, public.allocation_result to authenticated;
grant all on public.term_lottery, public.allocation_run, public.allocation_result to service_role;
select app.gan_chan_chi_doc('public.term_lottery');
select app.gan_chan_chi_doc('public.allocation_run');
select app.gan_chan_chi_doc('public.allocation_result');

-- ------------------------------------------------------------------ dau van tay du lieu dau vao cua dong co
-- sha256 cua moi dong ma dong co doc (cung cac cot docNguonXuat doc), sap thu tu co dinh. row(...)::text giu null khac rong.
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
       where c.term_id = p_term and c.type = 'SELECTIVE') k)
  ), 'UTF8')), 'hex')
$$;
revoke all on function app.dau_van_tay_xep(uuid) from public;

-- ------------------------------------------------------------------ kiem tra chung cho ham dich vu
-- Loi (jsonb) hoac null neu p_user duoc xep hoc ky p_term luc nay.
create or replace function app.kiem_tra_xep(p_term uuid, p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
begin
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb);
  end if;
  select * into t from public.term where id = p_term;
  if not found or p_user is null then
    return jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb);
  end if;
  if not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active')
          or exists (select 1 from public.platform_admin pa where pa.user_id = p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase not in ('CLOSED', 'DEMAND_REVIEW', 'ALLOCATED') then
    return jsonb_build_object('code', 'sai_giai_doan_xep', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $$;
revoke all on function app.kiem_tra_xep(uuid, uuid) from public;

-- ------------------------------------------------------------------ lay_hat_giong (service_role)
create or replace function public.lay_hat_giong(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_xep(p_term, p_user);
  v_seed integer;
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(v_loi));
  end if;
  -- 31 bit ngau nhien tu gen_random_uuid (nguon ngau nhien manh cua may chu), chi sinh MOT lan cho moi hoc ky.
  insert into public.term_lottery (term_id, org_id, seed)
  select t.id, t.org_id, (('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint & 2147483647)::integer
  from public.term t where t.id = p_term
  on conflict (term_id) do nothing;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  -- Dau van tay TRUOC khi dong co doc du lieu; ghi_lan_xep so lai de biet du lieu khong doi trong luc xep.
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('seed', v_seed, 'dau_van_tay', app.dau_van_tay_xep(p_term)));
end $$;

-- ------------------------------------------------------------------ ghi_lan_xep (service_role)
-- p_rows: [{membership_id, day_id, club_id|null, rank|null, tier|null, round|null, lottery_no|null, reason, lines[]}]
-- Moi hoc sinh x buoi dung MOT dong; hoc sinh phai la hoc sinh cua truong, buoi/CLB phai thuoc hoc ky va CLB dung buoi.
-- p_dau_van_tay: dau van tay lay_hat_giong tra TRUOC khi doc du lieu; khac voi luc ghi -> du_lieu_da_doi (xep lai).
-- Bo trong (null): luu dau van tay luc ghi (chi cho test va cong cu; duong xep tren web luon truyen).
create or replace function public.ghi_lan_xep(p_term uuid, p_user uuid, p_seed integer, p_input_hash text,
                                              p_result_hash text, p_rows jsonb, p_dau_van_tay text default null)
  returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_xep(p_term, p_user);
  t public.term;
  v_khoa integer;
  v_n integer;
  v_hop_le integer;
  v_run uuid;
  v_stats jsonb;
  v_dvt text;
  sai jsonb := jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb));
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(v_loi));
  end if;
  select * into t from public.term where id = p_term for update;
  select seed into v_khoa from public.term_lottery where term_id = p_term;
  if v_khoa is null or p_seed is distinct from v_khoa then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'hat_giong_da_khoa', 'params', jsonb_build_object('cu', v_khoa))));
  end if;
  v_dvt := app.dau_van_tay_xep(p_term);
  if p_dau_van_tay is not null and p_dau_van_tay is distinct from v_dvt then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'du_lieu_da_doi', 'params', '{}'::jsonb)));
  end if;
  if (select count(*) from public.allocation_run r where r.term_id = p_term and r.created_at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'qua_nhieu_lan_xep', 'params', jsonb_build_object('toi_da', 20))));
  end if;
  if p_input_hash is null or p_input_hash !~ '^[0-9a-f]{64}$' or p_result_hash is null or p_result_hash !~ '^[0-9a-f]{64}$'
     or p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0
     or jsonb_array_length(p_rows) > 60000 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', sai);
  end if;

  create temporary table if not exists pg_temp.c1_dong (
    membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text, round_num integer, lottery_no integer,
    reason text, lines jsonb) on commit drop;
  truncate pg_temp.c1_dong;
  begin
    insert into pg_temp.c1_dong
    select x.membership_id, x.day_id, x.club_id, x.rank, x.tier, x.round, x.lottery_no, coalesce(x.reason, ''),
           coalesce(x.lines, '[]'::jsonb)
    from jsonb_to_recordset(p_rows) as x(membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text,
                                         round integer, lottery_no integer, reason text, lines jsonb);
  exception when others then
    return jsonb_build_object('ok', false, 'data', null, 'errors', sai);
  end;
  select count(*) into v_n from pg_temp.c1_dong;
  select count(*) into v_hop_le
  from pg_temp.c1_dong d
  join public.membership m on m.id = d.membership_id and m.org_id = t.org_id and m.role = 'student'
  join public.session_day sd on sd.id = d.day_id and sd.term_id = p_term
  left join public.club c on c.id = d.club_id
  where (d.club_id is null or (c.term_id = p_term and c.day_id = d.day_id))
    and (d.rank is null or d.rank >= 1) and char_length(d.reason) <= 600 and jsonb_typeof(d.lines) = 'array'
    and (d.tier is null or char_length(d.tier) <= 32);
  if v_hop_le <> v_n or v_n <> (select count(*) from (select distinct membership_id, day_id from pg_temp.c1_dong) k) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', sai);
  end if;

  select jsonb_build_object(
           'so_dong', count(*),
           'so_hoc_sinh', count(distinct membership_id),
           'nv1', count(*) filter (where rank = 1),
           'nv2_3', count(*) filter (where rank between 2 and 3),
           'da_xep', count(*) filter (where club_id is not null),
           'tu_do_thay', count(*) filter (where club_id is not null and rank is null),
           'chua_xep', count(*) filter (where club_id is null),
           'ty_le_nv1', case when count(*) = 0 then 0
                             else round(100.0 * count(*) filter (where rank = 1) / count(*), 1) end)
    into v_stats from pg_temp.c1_dong;

  insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash, stats, dau_van_tay, created_by)
  values (t.org_id, p_term, p_seed, p_input_hash, p_result_hash, v_stats, v_dvt, p_user)
  returning id into v_run;
  insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num,
                                        lottery_no, reason, lines)
  select v_run, p_term, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines
  from pg_temp.c1_dong;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, p_user, 'xep_thu', 'term', p_term, null,
          jsonb_build_object('run_id', v_run, 'seed', p_seed, 'input_hash', p_input_hash, 'stats', v_stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('run_id', v_run, 'stats', v_stats));
end $$;

-- ------------------------------------------------------------------ chon_lan_xep (admin, authenticated)
create or replace function public.chon_lan_xep(p_run uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  t public.term;
  v_moi uuid;
  v_cu uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  select * into r from public.allocation_run where id = p_run;
  if not found or not (public.has_role(r.org_id, array['school_admin']) or public.is_platform_admin()) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select * into t from public.term where id = r.term_id for update;
  if t.phase not in ('CLOSED', 'DEMAND_REVIEW', 'ALLOCATED') then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'sai_giai_doan_xep', 'params', jsonb_build_object('giai_doan', t.phase))));
  end if;
  select id into v_moi from public.allocation_run where term_id = r.term_id order by created_at desc, id desc limit 1;
  if v_moi <> r.id then
    -- Chi lan xep moi nhat (tren du lieu hien tai) duoc cong bo. Muon dung lai lan cu: xep lai (cung hat giong, cung ket qua).
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_phai_lan_moi_nhat', 'params', '{}'::jsonb)));
  end if;
  -- CLB, suc chua, hoc sinh, nguyen vong hay diem doi sau lan xep nay -> ket qua cu khong con dung: phai xep lai.
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_xep(r.term_id) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_da_doi', 'params', '{}'::jsonb)));
  end if;
  select id into v_cu from public.allocation_run where term_id = r.term_id and chosen_at is not null;
  update public.allocation_run set chosen_at = null where term_id = r.term_id and chosen_at is not null and id <> r.id;
  update public.allocation_run set chosen_at = now() where id = r.id and chosen_at is null;
  update public.term set allocation_done_at = now() where id = r.term_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (r.org_id, v_uid, 'chon_lan_xep', 'term', r.term_id, jsonb_build_object('run_id', v_cu),
          jsonb_build_object('run_id', r.id, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', r.id));
end $$;

revoke all on function public.lay_hat_giong(uuid, uuid), public.ghi_lan_xep(uuid, uuid, integer, text, text, jsonb, text),
  public.chon_lan_xep(uuid) from public, anonymous, authenticated;
grant execute on function public.lay_hat_giong(uuid, uuid), public.ghi_lan_xep(uuid, uuid, integer, text, text, jsonb, text)
  to service_role;
grant execute on function public.chon_lan_xep(uuid) to authenticated, service_role;
