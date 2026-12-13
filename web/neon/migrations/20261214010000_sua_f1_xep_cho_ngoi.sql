-- SUA-F1: sửa lỗi xếp chỗ ngồi (C1) và danh sách chờ (C6, D6) theo 7 báo cáo kiểm tra. Không sửa migration cũ.
--  B1  ghi_lan_xep: lần xếp mới xoá lần đã chọn (chosen_at) và term.allocation_done_at -> ALLOCATED -> PUBLISHED bị từ chối
--      cho tới khi chọn lại; học sinh không bao giờ thấy lần xếp cũ.
--  B2  ghi_lan_xep: khoá hàng term RỒI mới kiểm giai đoạn (đọc lại phase sau `for update`).
--  I4  chon_lan_xep: che_do_chi_doc.
--  B3/B4  tra_cho, tra_cho_do_vang, tra_loi_loi_moi: cùng thứ tự khoá, khoá membership của học sinh TRƯỚC (for no key update:
--      loại trừ nhau nhưng không chặn khoá khoá-ngoại của insert seat_offer/placement_change, nên không bế tắc), rồi đọc lại chỗ hiện tại.
--  B5  nhận lời mời kiểm lại sức chứa (không tính chính lời mời); hạ sức chứa -> lời mời mở vượt sức chứa thành 'huy' + báo em.
--  B6  moi_cho_trong giữ thứ tự danh sách chờ: em đứng trước đang vướng lời mời khác cùng buổi thì GIỮ chỗ (không nhảy cóc);
--      sau mỗi lần trả lời / hết hạn / bỏ chỗ chạy lại moi_cho_trong cho mọi CLB cùng buổi em có dòng chờ.
--  S8  placement_change chỉ-thêm; seat_offer chỉ đổi trang_thai / tra_loi_luc (mọi vai, kể cả service_role).
--  I9  một mốc clock_timestamp cho het_luc, placement_change.club_id ON DELETE RESTRICT, nhận lời mời kiểm het_luc sau khoá.

-- ================================================================== C1
create or replace function public.ghi_lan_xep(p_term uuid, p_user uuid, p_seed integer, p_input_hash text,
                                              p_result_hash text, p_rows jsonb, p_dau_van_tay text default null)
  returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb;
  t public.term;
  v_cu uuid;
  v_khoa integer;
  v_n integer;
  v_hop_le integer;
  v_run uuid;
  v_stats jsonb;
  v_dvt text;
  sai jsonb := jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb));
begin
  -- B2: khoá hàng term TRƯỚC, rồi mới kiểm quyền/giai đoạn (kiem_tra_xep đọc lại phase sau khi khoá).
  select * into t from public.term where id = p_term for update;
  v_loi := app.kiem_tra_xep(p_term, p_user);
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(v_loi));
  end if;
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
  -- B1: có lần xếp mới hơn thì lần đã chọn không còn là lần mới nhất -> bỏ chọn và đóng lại cổng ALLOCATED -> PUBLISHED.
  update public.allocation_run set chosen_at = null
   where term_id = p_term and chosen_at is not null and id <> v_run returning id into v_cu;
  if v_cu is not null then
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
    values (t.org_id, p_user, 'huy_chon_lan_xep', 'term', p_term, jsonb_build_object('run_id', v_cu), jsonb_build_object('run_moi', v_run));
  end if;
  update public.term set allocation_done_at = null where id = p_term and allocation_done_at is not null;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('run_id', v_run, 'stats', v_stats));
end $$;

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
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb)));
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

-- ================================================================== C6 / D6
-- I9: xoá CLB còn dấu vết đổi chỗ thì bị từ chối (trước: club_id tự về null, mất thông tin chỗ).
alter table public.placement_change drop constraint if exists placement_change_club_id_fkey;
alter table public.placement_change add constraint placement_change_club_id_fkey
  foreign key (club_id) references public.club (id) on delete restrict;

-- S8: placement_change chỉ thêm. seat_offer chỉ đổi trang_thai / tra_loi_luc, và chỉ khi lời mời còn 'cho'.
-- Xoá dây chuyền từ học kỳ / trường / học sinh (xoá lồng trong trigger khoá ngoại, độ sâu > 1) vẫn được.
-- Chỉ tắt được bằng session_replication_role = replica (chỉ superuser), dùng cho dữ liệu thử.
create or replace function app.khoa_placement_change() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  raise exception 'placement_change: chi them, khong sua hoac xoa' using errcode = '42501';
end $$;
revoke all on function app.khoa_placement_change() from public;
drop trigger if exists placement_change_khoa on public.placement_change;
create trigger placement_change_khoa before update or delete on public.placement_change
  for each row execute function app.khoa_placement_change();

create or replace function app.khoa_seat_offer() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 then return old; end if;
    raise exception 'seat_offer: khong xoa' using errcode = '42501';
  end if;
  if (to_jsonb(new) - 'trang_thai' - 'tra_loi_luc') is distinct from (to_jsonb(old) - 'trang_thai' - 'tra_loi_luc') then
    raise exception 'seat_offer: chi doi trang_thai va tra_loi_luc' using errcode = '42501';
  end if;
  if old.trang_thai <> 'cho' and (new.trang_thai is distinct from old.trang_thai or new.tra_loi_luc is distinct from old.tra_loi_luc) then
    raise exception 'seat_offer: loi moi da dong khong doi lai' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.khoa_seat_offer() from public;
drop trigger if exists seat_offer_khoa on public.seat_offer;
create trigger seat_offer_khoa before update or delete on public.seat_offer
  for each row execute function app.khoa_seat_offer();

-- B5: hạ sức chứa -> lời mời mở vượt (sức chứa - đang giữ) bị huỷ, giữ người đứng trước; báo em bị huỷ.
create or replace function app.huy_loi_moi_vuot_suc_chua() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  t public.term;
  v_giu integer;
  r record;
begin
  if new.capacity is null or new.type = 'FREE' or new.capacity >= coalesce(old.capacity, 2147483647) then return null; end if;
  if not exists (select 1 from public.seat_offer o where o.club_id = new.id and o.trang_thai = 'cho') then return null; end if;
  select * into t from public.term where id = new.term_id;
  select count(*) into v_giu from app.cho_hien_tai(new.term_id) h where h.club_id = new.id;
  for r in
    select o.id, o.membership_id from public.seat_offer o
     where o.club_id = new.id and o.trang_thai = 'cho'
     order by o.waitlist_pos nulls last, o.created_at, o.id
     offset greatest(new.capacity - v_giu, 0)
  loop
    update public.seat_offer set trang_thai = 'huy', tra_loi_luc = clock_timestamp() where id = r.id;
    insert into public.notification (user_id, org_id, kind, payload)
    select m.user_id, t.org_id, 'loi_moi_huy', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', new.name)
      from public.membership m where m.id = r.membership_id and m.user_id is not null;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (t.org_id, app.uid(), 'loi_moi_huy', 'club', new.id, jsonb_build_object('membership_id', r.membership_id, 'capacity', new.capacity));
  end loop;
  return null;
end $$;
revoke all on function app.huy_loi_moi_vuot_suc_chua() from public;
drop trigger if exists club_huy_loi_moi on public.club;
create trigger club_huy_loi_moi after update of capacity on public.club
  for each row execute function app.huy_loi_moi_vuot_suc_chua();

-- B6: chạy lại moi_cho_trong cho mọi CLB cùng buổi mà em có dòng chờ trong lần xếp đã chọn (theo id CLB: thứ tự khoá cố định).
create or replace function app.moi_lai_cho_ngay(p_term uuid, p_ms uuid, p_day uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_run uuid;
  v_clb uuid;
  v_n integer := 0;
begin
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null;
  if v_run is null then return 0; end if;
  for v_clb in
    select distinct (l ->> 'club_id')::uuid as club_id
      from public.allocation_result k cross join lateral jsonb_array_elements(k.lines) l
     where k.run_id = v_run and k.membership_id = p_ms and k.day_id = p_day and jsonb_typeof(l -> 'waitlist_pos') = 'number'
     order by 1
  loop
    v_n := v_n + app.moi_cho_trong(v_clb);
  end loop;
  return v_n;
end $$;
revoke all on function app.moi_lai_cho_ngay(uuid, uuid, uuid) from public;
grant execute on function app.moi_lai_cho_ngay(uuid, uuid, uuid) to service_role;

-- Vòng 2 (checker): khoá MỌI CLB liên quan của một em theo thứ tự id trước khi mời lại (tránh bế tắc 40P01 giữa hai giao dịch).
-- Thứ tự khoá chung: membership -> CLB (theo id) -> seat_offer. Trigger hạ sức chứa cũng đi CLB -> seat_offer.
create or replace function app.khoa_clb_cho(p_term uuid, p_ms uuid, p_day uuid, p_them uuid[]) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.club c
   where c.id = any (coalesce(p_them, '{}'::uuid[]) || array(
           select distinct (l ->> 'club_id')::uuid
             from public.allocation_run r
             join public.allocation_result k on k.run_id = r.id
             cross join lateral jsonb_array_elements(k.lines) l
            where r.term_id = p_term and r.chosen_at is not null and k.membership_id = p_ms and k.day_id = p_day
              and jsonb_typeof(l -> 'waitlist_pos') = 'number'))
   order by c.id for update;
end $$;
revoke all on function app.khoa_clb_cho(uuid, uuid, uuid, uuid[]) from public;
grant execute on function app.khoa_clb_cho(uuid, uuid, uuid, uuid[]) to service_role;

-- moi_cho_trong: I9 một mốc het_luc; B6 giữ thứ tự (em đứng trước đang vướng lời mời khác cùng buổi -> dừng, không nhảy cóc).
create or replace function app.moi_cho_trong(p_club uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
  v_run uuid;
  v_trong integer;
  v_moi integer := 0;
  v_het timestamptz;
  v_ins integer;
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
    e := null;
    select k.membership_id, (l ->> 'waitlist_pos')::integer as vt, nullif(l ->> 'rank', '')::integer as hang,
           exists (select 1 from public.seat_offer o where o.membership_id = k.membership_id and o.day_id = c.day_id
                                                       and o.trang_thai = 'cho') as vuong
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
     order by (l ->> 'waitlist_pos')::integer, k.membership_id
     limit 1;
    exit when e.membership_id is null or e.vuong;
    v_het := clock_timestamp() + interval '48 hours';
    -- Hai CLB cùng mời một em một lúc: bản ghi thứ hai bị chỉ mục duy nhất chặn -> coi như em đang vướng, dừng (không lỗi 23505).
    insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, rank, waitlist_pos, het_luc)
    values (t.id, t.org_id, p_club, c.day_id, e.membership_id, e.hang, e.vt, v_het)
    on conflict do nothing;
    get diagnostics v_ins = row_count;
    exit when v_ins = 0;
    insert into public.notification (user_id, org_id, kind, payload)
    select m.user_id, t.org_id, 'moi_vao_clb',
           jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'het_luc', v_het)
      from public.membership m where m.id = e.membership_id and m.user_id is not null;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (t.org_id, app.uid(), 'loi_moi_tao', 'club', p_club, jsonb_build_object('membership_id', e.membership_id, 'waitlist_pos', e.vt));
    v_moi := v_moi + 1;
  end loop;
  return v_moi;
end $$;

-- het_han_loi_moi: hết hạn xong mời lại theo thứ tự cho cả những CLB khác cùng buổi của em vừa hết hạn.
create or replace function app.het_han_loi_moi(p_term uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_truoc uuid;
  v_n integer := 0;
begin
  if app.chi_doc_dang_bat() then return 0; end if;
  for r in
    with x as (
      update public.seat_offer set trang_thai = 'het_han', tra_loi_luc = clock_timestamp()
       where term_id = p_term and trang_thai = 'cho' and het_luc <= clock_timestamp()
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

-- tra_loi_loi_moi: B3 khoá membership trước; B5 kiểm lại sức chứa; I9 kiểm het_luc sau khoá; B6 mời lại theo thứ tự.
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
  perform 1 from public.membership m where m.id = o.membership_id for no key update;
  select h.club_id into v_cu from app.cho_hien_tai(o.term_id) h where h.membership_id = o.membership_id and h.day_id = o.day_id;
  perform app.khoa_clb_cho(o.term_id, o.membership_id, o.day_id, array[o.club_id, v_cu]);
  perform app.het_han_loi_moi(o.term_id);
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

-- tra_cho: B3 khoá membership của em TRƯỚC rồi đọc lại chỗ hiện tại (trả chỗ hai lần cùng lúc: lần hai thấy đã trả).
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
  perform app.het_han_loi_moi(p_term);
  perform app.moi_cho_trong(v_clb);
  perform app.moi_lai_cho_ngay(p_term, v_ms, p_day);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('club_id', v_clb));
end $$;

-- tra_cho_do_vang (D6): B4 khoá membership TRƯỚC rồi đọc lại chỗ hiện tại và số buổi vắng.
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
  perform app.het_han_loi_moi(t.id);
  perform app.moi_cho_trong(p_club);
  perform app.moi_lai_cho_ngay(t.id, p_ms, c.day_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('vang_gan_day', v_vang));
end $$;

revoke all on function public.ghi_lan_xep(uuid, uuid, integer, text, text, jsonb, text), public.chon_lan_xep(uuid),
  public.tra_loi_loi_moi(uuid, boolean), public.tra_cho(uuid, uuid), public.tra_cho_do_vang(uuid, uuid)
  from public, anonymous, authenticated;
grant execute on function public.ghi_lan_xep(uuid, uuid, integer, text, text, jsonb, text) to service_role;
grant execute on function public.chon_lan_xep(uuid), public.tra_loi_loi_moi(uuid, boolean), public.tra_cho(uuid, uuid),
  public.tra_cho_do_vang(uuid, uuid) to authenticated, service_role;
