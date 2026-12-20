-- T1-5 "Cơ hội thứ hai": vòng 2 của BS2 thêm phạm vi `doi_clb` — học sinh ĐANG có chỗ xin đổi CLB trên phần chỗ dư, ở pha
-- MONITORING, ngày 14–18 sau công bố. Không có bảng, động cơ hay trang song song: cùng round2_window / round2_preference / ghi_vong_2 /
-- cong_bo_vong_2 của BS2, thêm một tham số phạm vi mặc định là hành vi cũ (`chua_co_cho`, quy tắc 1).
--
-- Bất biến:
--  * Không ai đang giữ chỗ bị đẩy ra: chỉ chia phần chỗ dư.
--  * Danh sách chờ đi trước: chỗ có lời mời C6 mở hoặc đang được giữ (B6) tính là đã có người; CLB còn người chờ đủ điều kiện C6 thì
--    KHÔNG mở cho `doi_clb` (cùng vị từ với moi_cho_trong, hàm dùng chung app.c6_ung_vien).
--  * Ưu tiên = khoá đóng băng của BS2 (cùng hạt giống, cùng bộ số bốc thăm, cùng điểm); không đọc hạng hay kết quả cũ (quy tắc 2).
--  * Không bao giờ đọc khao_sat_tuan3. Mốc công bố lấy từ audit_log như BS1 (app.khao_sat_cua_so chỉ đọc audit_log).
--  * Phạm vi `chua_co_cho` cho ra đúng số như trước (mọi test BS2 giữ nguyên).
-- Trả {ok, data, errors}; thông báo nằm ở web/messages, mã lỗi ở đây.

-- ================================================================== L1: chỗ dư cho `doi_clb`
-- Em đã đổi CLB bằng "Cơ hội thứ hai" trong học kỳ: không nhận lời mời C6 nào nữa (bịt lỗ hạng rỗng) và không xin lần hai.
create or replace function app.da_doi_co_hoi_2(p_term uuid, p_ms uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.placement_change pc where pc.term_id = p_term and pc.membership_id = p_ms and pc.ly_do = 'co_hoi_2')
$$;
revoke all on function app.da_doi_co_hoi_2(uuid, uuid) from public;
grant execute on function app.da_doi_co_hoi_2(uuid, uuid) to service_role;

-- Người chờ đủ điều kiện C6 của một CLB (vị từ của moi_cho_trong, nay dùng chung): dòng chờ trong lần xếp đã chọn, học sinh đang hoạt động,
-- chỗ hiện tại khác CLB này và kém hơn (hoặc chưa có chỗ), chưa từng có lời mời của CLB này, chưa đổi bằng "Cơ hội thứ hai".
-- `vuong`: đang giữ một lời mời mở khác cùng buổi (B6: moi_cho_trong dừng ở em này và để trống chỗ).
create or replace function app.c6_ung_vien(p_club uuid)
returns table (membership_id uuid, vt integer, hang integer, vuong boolean)
language sql stable security definer set search_path = ''
as $$
  select k.membership_id, (l ->> 'waitlist_pos')::integer, nullif(l ->> 'rank', '')::integer,
         exists (select 1 from public.seat_offer o where o.membership_id = k.membership_id and o.day_id = c.day_id and o.trang_thai = 'cho')
    from public.club c
    join public.allocation_run r on r.term_id = c.term_id and r.chosen_at is not null
    join public.allocation_result k on k.run_id = r.id and k.day_id = c.day_id
    cross join lateral jsonb_array_elements(k.lines) l
    join public.membership m on m.id = k.membership_id and m.role = 'student' and m.status = 'active'
    join app.cho_hien_tai(c.term_id) h on h.membership_id = k.membership_id and h.day_id = k.day_id
   where c.id = p_club
     and l ->> 'club_id' = p_club::text
     and jsonb_typeof(l -> 'waitlist_pos') = 'number'
     and h.club_id is distinct from p_club
     and (h.club_id is null or coalesce(h.rank, 1000000) > coalesce(nullif(l ->> 'rank', '')::integer, 1000000))
     and not exists (select 1 from public.seat_offer o where o.membership_id = k.membership_id and o.club_id = p_club)
     and not app.da_doi_co_hoi_2(c.term_id, k.membership_id)
$$;
revoke all on function app.c6_ung_vien(uuid) from public;
grant execute on function app.c6_ung_vien(uuid) to service_role;

-- moi_cho_trong (bản sua_f1) đọc ứng viên từ app.c6_ung_vien. Khác duy nhất: em đã đổi bằng "Cơ hội thứ hai" không được mời nữa.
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
    select u.membership_id, u.vt, u.hang, u.vuong into e
      from app.c6_ung_vien(p_club) u
     order by u.vt, u.membership_id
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

-- Chỗ dư cho `doi_clb`: mọi CLB đã duyệt của học kỳ. CLB tự do: không giới hạn (con_lai null). CLB giới hạn/tuyển chọn:
-- sức chứa - đang giữ - lời mời mở (như BS2), và bằng 0 khi CLB còn người chờ đủ điều kiện C6 (gồm cả chỗ B6 đang giữ).
create or replace function app.vong2_chi_tieu_doi(p_term uuid)
returns table (club_id uuid, day_id uuid, loai text, suc_chua integer, dang_giu integer, loi_moi_mo integer, co_nguoi_cho boolean,
               con_lai integer)
language sql stable security definer set search_path = ''
as $$
  with giu as (select h.club_id, count(*)::integer as n from app.cho_hien_tai(p_term) h where h.club_id is not null group by h.club_id),
       moi as (select o.club_id, count(*)::integer as n from public.seat_offer o where o.term_id = p_term and o.trang_thai = 'cho' group by o.club_id)
  select c.id, c.day_id, c.type, c.capacity, coalesce(g.n, 0), coalesce(m.n, 0), x.cho,
         case when c.type = 'FREE' or c.capacity is null then null
              when x.cho then 0
              else greatest(0, c.capacity - coalesce(g.n, 0) - coalesce(m.n, 0)) end
    from public.club c
    left join giu g on g.club_id = c.id
    left join moi m on m.club_id = c.id
    cross join lateral (select c.type <> 'FREE' and c.capacity is not null
                               and exists (select 1 from app.c6_ung_vien(c.id)) as cho) x
   where c.term_id = p_term and c.approved
$$;
revoke all on function app.vong2_chi_tieu_doi(uuid) from public;
grant execute on function app.vong2_chi_tieu_doi(uuid) to service_role;

-- ================================================================== L2: phạm vi, cửa sổ, ai đủ điều kiện
alter table public.placement_change drop constraint if exists placement_change_ly_do_check;
alter table public.placement_change add constraint placement_change_ly_do_check
  check (ly_do in ('nhan_loi_moi', 'tra_cho', 'vang', 'vong_2', 'co_hoi_2'));   -- giữ nguyên các giá trị cũ

-- Mỗi học kỳ một dòng cửa cho mỗi phạm vi; cùng lúc chỉ MỘT cửa đang mở. cho_vang / tran_roi_clb chỉ dùng cho doi_clb.
alter table public.round2_window drop constraint if exists round2_window_pham_vi_check;
alter table public.round2_window add constraint round2_window_pham_vi_check check (pham_vi in ('chua_co_cho', 'doi_clb'));
alter table public.round2_window add column if not exists cho_vang boolean not null default false;
alter table public.round2_window add column if not exists tran_roi_clb integer;
alter table public.round2_window drop constraint if exists round2_window_doi_clb_check;
alter table public.round2_window add constraint round2_window_doi_clb_check
  check ((tran_roi_clb is null or tran_roi_clb > 0) and (pham_vi = 'doi_clb' or (not cho_vang and tran_roi_clb is null)));
alter table public.round2_window drop constraint if exists round2_window_pkey;
alter table public.round2_window add constraint round2_window_pkey primary key (term_id, pham_vi);
create unique index if not exists round2_window_mot_cua_mo on public.round2_window (term_id) where trang_thai = 'mo';

-- Danh sách theo phạm vi; doi_clb không giới hạn 5 (giới hạn thật là số CLB mở trong buổi).
alter table public.round2_preference add column if not exists pham_vi text not null default 'chua_co_cho';
alter table public.round2_preference drop constraint if exists round2_preference_pham_vi_check;
alter table public.round2_preference add constraint round2_preference_pham_vi_check check (pham_vi in ('chua_co_cho', 'doi_clb'));
alter table public.round2_preference drop constraint if exists round2_preference_rank_check;
alter table public.round2_preference add constraint round2_preference_rank_check
  check (rank >= 1 and rank <= case when pham_vi = 'doi_clb' then 100 else 5 end);
alter table public.round2_preference drop constraint if exists round2_preference_pkey;
alter table public.round2_preference add constraint round2_preference_pkey primary key (pham_vi, membership_id, day_id, club_id);
alter table public.round2_preference drop constraint if exists round2_preference_membership_id_day_id_rank_key;
alter table public.round2_preference drop constraint if exists round2_preference_hang_key;
alter table public.round2_preference add constraint round2_preference_hang_key unique (pham_vi, membership_id, day_id, rank);

-- Lần xếp vòng 2 ghi phạm vi của nó (null ở vòng 1 và ở các lần vòng 2 cũ của BS2 = chua_co_cho).
alter table public.allocation_run add column if not exists pham_vi text;
alter table public.allocation_run drop constraint if exists allocation_run_pham_vi_check;
alter table public.allocation_run add constraint allocation_run_pham_vi_check
  check (pham_vi is null or (vong = 2 and pham_vi in ('chua_co_cho', 'doi_clb')));

-- Mốc "Cơ hội thứ hai": công bố (lần đầu PUBLISHED, như BS1) + 14 ngày mở, + 18 ngày đóng; BS1 mở khảo sát ở + 21 ngày.
create or replace function app.co_hoi_2_moc(p_term uuid)
returns table (cong_bo timestamptz, mo timestamptz, dong timestamptz, khao_sat_mo timestamptz)
language sql stable security definer set search_path = ''
as $$
  select w.cong_bo, w.cong_bo + interval '14 days', w.cong_bo + interval '18 days', w.mo from app.khao_sat_cua_so(p_term) w
$$;
revoke all on function app.co_hoi_2_moc(uuid) from public;
grant execute on function app.co_hoi_2_moc(uuid) to service_role;

-- Ai được xin đổi: học sinh đang hoạt động CÓ chỗ ở buổi đó; chưa đổi bằng "Cơ hội thứ hai" trong học kỳ; em bị nhả do vắng (D6, thay đổi
-- cuối là 'vang') chỉ khi admin bật cho_vang. Em chưa có chỗ (hay tự trả chỗ) thuộc phạm vi chua_co_cho, không vào đây.
create or replace function app.vong2_du_dieu_kien_doi(p_term uuid, p_cho_vang boolean)
returns table (membership_id uuid, day_id uuid, club_id uuid)
language sql stable security definer set search_path = ''
as $$
  select h.membership_id, h.day_id, h.club_id
    from app.cho_hien_tai(p_term) h
    join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active'
   where not app.da_doi_co_hoi_2(p_term, h.membership_id)
     and (h.club_id is not null
          or (coalesce(p_cho_vang, false)
              and (select pc.ly_do from public.placement_change pc
                    where pc.term_id = p_term and pc.membership_id = h.membership_id and pc.day_id = h.day_id
                    order by pc.id desc limit 1) = 'vang'))
$$;
revoke all on function app.vong2_du_dieu_kien_doi(uuid, boolean) from public;
grant execute on function app.vong2_du_dieu_kien_doi(uuid, boolean) to service_role;

-- Cùng hàm cho hai phạm vi (doi_clb đọc cho_vang của cửa).
create or replace function app.vong2_dk(p_term uuid, p_pham_vi text)
returns table (membership_id uuid, day_id uuid)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_pham_vi = 'doi_clb' then
    return query select e.membership_id, e.day_id from app.vong2_du_dieu_kien_doi(p_term,
      coalesce((select w.cho_vang from public.round2_window w where w.term_id = p_term and w.pham_vi = 'doi_clb'), false)) e;
  else
    return query select e.membership_id, e.day_id from app.vong2_du_dieu_kien(p_term) e;
  end if;
end $$;
revoke all on function app.vong2_dk(uuid, text) from public;
grant execute on function app.vong2_dk(uuid, text) to service_role;

-- CLB em được chọn khi xin đổi: CLB đã duyệt cùng buổi đang mở (tự do, hoặc còn chỗ dư theo L1), trừ CLB em đang học;
-- CLB tuyển chọn chỉ khi em ĐÃ THI và ĐẠT điểm đạt (đúng luật vòng chính: FA-DAA bỏ em chưa thi/dưới sàn). Không trả số chỗ.
create or replace function app.vong2_clb_chon_duoc_doi(p_term uuid, p_ms uuid, p_day uuid)
returns table (club_id uuid, name text, type text)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, c.type
    from app.vong2_chi_tieu_doi(p_term) k
    join public.club c on c.id = k.club_id
   where k.day_id = p_day and (k.loai = 'FREE' or k.con_lai > 0)
     and c.id is distinct from (select h.club_id from app.cho_hien_tai(p_term) h where h.membership_id = p_ms and h.day_id = p_day)
     and (c.type <> 'SELECTIVE' or exists (
            select 1 from public.score sc join public.challenge ch on ch.id = sc.challenge_id
             where ch.club_id = c.id and sc.membership_id = p_ms and sc.final_score >= ch.pass_mark))
$$;
revoke all on function app.vong2_clb_chon_duoc_doi(uuid, uuid, uuid) from public;
grant execute on function app.vong2_clb_chon_duoc_doi(uuid, uuid, uuid) to service_role;

-- Kiểm tra chung cho hàm admin của doi_clb: như app.kiem_tra_vong2 nhưng chỉ ở pha MONITORING.
create or replace function app.kiem_tra_doi_clb(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t public.term;
begin
  if p_user is null then
    return jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb);
  end if;
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb);
  end if;
  select * into t from public.term where id = p_term for update;
  if not found then
    return jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb);
  end if;
  if not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active')
          or exists (select 1 from public.platform_admin pa where pa.user_id = p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase <> 'MONITORING' then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $$;
revoke all on function app.kiem_tra_doi_clb(uuid, uuid) from public;
grant execute on function app.kiem_tra_doi_clb(uuid, uuid) to service_role;

-- ------------------------------------------------------------------ mở / đóng (admin), thêm phạm vi
create or replace function app.mo_doi_clb(p_term uuid, p_het_han timestamptz, p_cho_vang boolean, p_tran_roi integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_loi jsonb := app.kiem_tra_doi_clb(p_term, v_uid);
  t public.term;
  w public.round2_window;
  m record;
  v_co boolean;
  v_base uuid;
  v_han timestamptz;
  v_hs integer;
  v_cho integer;
begin
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  if p_cho_vang is null or (p_tran_roi is not null and p_tran_roi < 1) or (p_het_han is not null and p_het_han <= now()) then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into t from public.term where id = p_term;
  select * into m from app.co_hoi_2_moc(p_term);
  if m.cong_bo is null or now() < m.mo or now() >= m.dong then
    return app.loi_c6('vong_2_ngoai_cua_so', jsonb_build_object('mo', m.mo, 'dong', m.dong));
  end if;
  v_han := least(coalesce(p_het_han, m.dong), m.dong);
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb';
  v_co := found;
  if v_co and w.trang_thai = 'mo' then return app.loi_c6('vong_2_da_mo'); end if;
  if v_co and w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if exists (select 1 from public.round2_window x where x.term_id = p_term and x.pham_vi <> 'doi_clb' and x.trang_thai = 'mo') then
    return app.loi_c6('vong_2_pham_vi_khac_dang_mo');
  end if;
  select id into v_base from public.allocation_run where term_id = p_term and chosen_at is not null and vong = 1;
  if v_base is null then return app.loi_c6('chua_chon_lan_xep'); end if;
  select count(distinct e.membership_id) into v_hs from app.vong2_du_dieu_kien_doi(p_term, p_cho_vang) e;
  select count(*) into v_cho from app.vong2_chi_tieu_doi(p_term) k where k.loai = 'FREE' or k.con_lai > 0;
  if v_hs = 0 then return app.loi_c6('vong_2_khong_co_hoc_sinh'); end if;
  if v_cho = 0 then return app.loi_c6('vong_2_khong_con_cho'); end if;
  if v_co then
    update public.round2_window set trang_thai = 'mo', het_han = v_han, closed_at = null, cho_vang = p_cho_vang, tran_roi_clb = p_tran_roi
     where term_id = p_term and pham_vi = 'doi_clb';
  else
    insert into public.round2_window (term_id, org_id, pham_vi, base_run_id, het_han, opened_by, cho_vang, tran_roi_clb)
    values (p_term, t.org_id, 'doi_clb', v_base, v_han, v_uid, p_cho_vang, p_tran_roi);
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct mb.user_id, t.org_id, 'co_hoi_2_mo', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'het_han', v_han)
    from app.vong2_du_dieu_kien_doi(p_term, p_cho_vang) e
    join public.membership mb on mb.id = e.membership_id and mb.user_id is not null
   where not exists (select 1 from public.notification n where n.user_id = mb.user_id and n.kind = 'co_hoi_2_mo'
                        and n.payload ->> 'term_id' = t.id::text and n.created_at > now() - interval '1 hour');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'mo_vong_2', 'term', p_term, null,
          jsonb_build_object('pham_vi', 'doi_clb', 'base_run_id', v_base, 'hoc_sinh', v_hs, 'clb_con_cho', v_cho, 'het_han', v_han,
                             'cho_vang', p_cho_vang, 'tran_roi_clb', p_tran_roi));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('hoc_sinh', v_hs, 'clb_con_cho', v_cho, 'base_run_id', v_base, 'het_han', v_han));
end $$;
revoke all on function app.mo_doi_clb(uuid, timestamptz, boolean, integer) from public;
grant execute on function app.mo_doi_clb(uuid, timestamptz, boolean, integer) to service_role;

drop function if exists public.mo_vong_2(uuid, timestamptz);
create or replace function public.mo_vong_2(p_term uuid, p_het_han timestamptz default null, p_pham_vi text default 'chua_co_cho',
                                            p_cho_vang boolean default false, p_tran_roi integer default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_loi jsonb;
  t public.term;
  w public.round2_window;
  v_base uuid;
  v_hs integer;
  v_cho integer;
  v_co boolean;
begin
  if p_pham_vi = 'doi_clb' then return app.mo_doi_clb(p_term, p_het_han, p_cho_vang, p_tran_roi); end if;
  v_loi := app.kiem_tra_vong2(p_term, v_uid);
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  if p_pham_vi is distinct from 'chua_co_cho' or p_cho_vang is distinct from false or p_tran_roi is not null then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into t from public.term where id = p_term;
  if p_het_han is not null and p_het_han <= now() then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho';
  v_co := found;
  if v_co and w.trang_thai = 'mo' then
    return app.loi_c6('vong_2_da_mo');
  end if;
  if v_co and w.trang_thai = 'cong_bo' then
    return app.loi_c6('vong_2_da_cong_bo');
  end if;
  if exists (select 1 from public.round2_window x where x.term_id = p_term and x.pham_vi <> 'chua_co_cho' and x.trang_thai = 'mo') then
    return app.loi_c6('vong_2_pham_vi_khac_dang_mo');
  end if;
  select id into v_base from public.allocation_run where term_id = p_term and chosen_at is not null and vong = 1;
  if v_base is null then
    return app.loi_c6('chua_chon_lan_xep');
  end if;
  select count(distinct membership_id) into v_hs from app.vong2_du_dieu_kien(p_term);
  select count(*) into v_cho from app.vong2_chi_tieu(p_term) where con_lai > 0;
  if v_hs = 0 then return app.loi_c6('vong_2_khong_co_hoc_sinh'); end if;
  if v_cho = 0 then return app.loi_c6('vong_2_khong_con_cho'); end if;
  if v_co then
    -- mở lại khi đang đóng: giữ nguyên các lần xếp thử cũ (lịch sử chỉ-thêm), danh sách học sinh đã nộp vẫn còn
    update public.round2_window set trang_thai = 'mo', het_han = p_het_han, closed_at = null where term_id = p_term and pham_vi = 'chua_co_cho';
  else
    insert into public.round2_window (term_id, org_id, base_run_id, het_han, opened_by)
    values (p_term, t.org_id, v_base, p_het_han, v_uid);
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct m.user_id, t.org_id, 'vong_2_mo',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'het_han', p_het_han)
    from app.vong2_du_dieu_kien(p_term) e
    join public.membership m on m.id = e.membership_id and m.user_id is not null
   where not exists (select 1 from public.notification n where n.user_id = m.user_id and n.kind = 'vong_2_mo'
                        and n.payload ->> 'term_id' = t.id::text and n.created_at > now() - interval '1 hour');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'mo_vong_2', 'term', p_term, null,
          jsonb_build_object('base_run_id', v_base, 'hoc_sinh', v_hs, 'clb_con_cho', v_cho, 'het_han', p_het_han));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('hoc_sinh', v_hs, 'clb_con_cho', v_cho, 'base_run_id', v_base));
end $$;

drop function if exists public.dong_vong_2(uuid);
create or replace function public.dong_vong_2(p_term uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_loi jsonb;
  w public.round2_window;
  v_nop integer;
begin
  if p_pham_vi is distinct from 'chua_co_cho' and p_pham_vi is distinct from 'doi_clb' then return app.loi_c6('du_lieu_sai'); end if;
  v_loi := case when p_pham_vi = 'doi_clb' then app.kiem_tra_doi_clb(p_term, v_uid) else app.kiem_tra_vong2(p_term, v_uid, true) end;
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = p_pham_vi for update;
  if not found then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai = 'dong' then return app.loi_c6('vong_2_da_dong'); end if;
  update public.round2_window set trang_thai = 'dong', closed_at = clock_timestamp() where term_id = p_term and pham_vi = p_pham_vi;
  select count(distinct membership_id) into v_nop from public.round2_preference where term_id = p_term and pham_vi = p_pham_vi;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (w.org_id, v_uid, 'dong_vong_2', 'term', p_term, null,
          case when p_pham_vi = 'doi_clb' then jsonb_build_object('da_nop', v_nop, 'pham_vi', 'doi_clb') else jsonb_build_object('da_nop', v_nop) end);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_nop', v_nop));
end $$;

revoke all on function public.mo_vong_2(uuid, timestamptz, text, boolean, integer), public.dong_vong_2(uuid, text) from public, anonymous;
grant execute on function public.mo_vong_2(uuid, timestamptz, text, boolean, integer), public.dong_vong_2(uuid, text) to authenticated, service_role;

-- ------------------------------------------------------------------ học sinh: xem / nộp danh sách, thêm phạm vi
create or replace function app.vong2_cua_toi_doi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  w public.round2_window;
  t public.term;
  v_ms uuid;
  v_ngay jsonb;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  select * into t from public.term where id = p_term;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb';
  select m.id into v_ms from public.membership m
   where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if t.id is null or w.term_id is null or v_ms is null then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'day_id', d.id, 'label', d.label,
           'clb_hien_tai', (select jsonb_build_object('id', c.id, 'name', c.name) from public.club c where c.id = e.club_id),
           'clb', (select coalesce(jsonb_agg(jsonb_build_object('id', x.club_id, 'name', x.name, 'type', x.type) order by x.name), '[]'::jsonb)
                     from app.vong2_clb_chon_duoc_doi(p_term, v_ms, d.id) x),
           'da_chon', (select coalesce(jsonb_agg(p.club_id order by p.rank), '[]'::jsonb)
                         from public.round2_preference p where p.pham_vi = 'doi_clb' and p.membership_id = v_ms and p.day_id = d.id))
         order by d.label), '[]'::jsonb)
    into v_ngay
    from app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e
    join public.session_day d on d.id = e.day_id
   where e.membership_id = v_ms;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'pham_vi', 'doi_clb', 'trang_thai', w.trang_thai, 'het_han', w.het_han, 'toi_da', null,
    'dang_mo', (w.trang_thai = 'mo' and t.phase = 'MONITORING' and (w.het_han is null or w.het_han > now())),
    'da_doi', app.da_doi_co_hoi_2(p_term, v_ms), 'ngay', v_ngay));
end $$;
revoke all on function app.vong2_cua_toi_doi(uuid) from public;
grant execute on function app.vong2_cua_toi_doi(uuid) to service_role;

drop function if exists public.vong2_cua_toi(uuid);
create or replace function public.vong2_cua_toi(p_term uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  w public.round2_window;
  t public.term;
  v_ngay jsonb;
begin
  if p_pham_vi = 'doi_clb' then return app.vong2_cua_toi_doi(p_term); end if;
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  select * into t from public.term where id = p_term;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho';
  if t.id is null or w.term_id is null
     or not exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active') then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'day_id', d.id, 'label', d.label,
           'clb', (select coalesce(jsonb_agg(jsonb_build_object('id', x.club_id, 'name', x.name, 'type', x.type) order by x.name), '[]'::jsonb)
                     from app.vong2_clb_chon_duoc(p_term, e.membership_id, d.id) x),
           'da_chon', (select coalesce(jsonb_agg(p.club_id order by p.rank), '[]'::jsonb)
                         from public.round2_preference p where p.pham_vi = 'chua_co_cho' and p.membership_id = e.membership_id and p.day_id = d.id))
         order by d.label), '[]'::jsonb)
    into v_ngay
    from app.vong2_du_dieu_kien(p_term) e
    join public.membership m on m.id = e.membership_id and m.user_id = v_uid
    join public.session_day d on d.id = e.day_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'trang_thai', w.trang_thai, 'het_han', w.het_han, 'toi_da', 5,
    'dang_mo', (w.trang_thai = 'mo' and t.phase in ('PUBLISHED', 'APPEAL') and (w.het_han is null or w.het_han > now())), 'ngay', v_ngay));
end $$;

create or replace function app.gui_doi_clb(p_term uuid, p_day uuid, p_clubs uuid[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  w public.round2_window;
  v_ms uuid;
  v_n integer;
  v_hop_le integer;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  if p_day is null or p_clubs is null or coalesce(array_length(p_clubs, 1), 0) > 100 or array_position(p_clubs, null) is not null
     or (select count(distinct x) from unnest(p_clubs) x) <> coalesce(array_length(p_clubs, 1), 0) then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into t from public.term where id = p_term;
  select m.id into v_ms from public.membership m
   where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if t.id is null or v_ms is null then return app.loi_c6('khong_du_quyen'); end if;
  -- khoá chia sẻ hàng cửa: dong_vong_2 (for update) và lần nộp loại trừ nhau
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb' for share;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'mo' or (w.het_han is not null and w.het_han <= now()) then return app.loi_c6('vong_2_da_dong'); end if;
  if t.phase <> 'MONITORING' then
    return app.loi_c6('sai_giai_doan_vong_2', jsonb_build_object('giai_doan', t.phase));
  end if;
  if not exists (select 1 from app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e where e.membership_id = v_ms and e.day_id = p_day) then
    return app.loi_c6('khong_du_quyen');
  end if;
  v_n := coalesce(array_length(p_clubs, 1), 0);
  select count(*) into v_hop_le from unnest(p_clubs) x(id)
   where exists (select 1 from app.vong2_clb_chon_duoc_doi(p_term, v_ms, p_day) k where k.club_id = x.id);
  if v_hop_le <> v_n then return app.loi_c6('vong_2_clb_khong_hop_le'); end if;
  perform pg_advisory_xact_lock(hashtextextended('doi_clb' || v_ms::text || p_day::text, 0));
  delete from public.round2_preference where pham_vi = 'doi_clb' and membership_id = v_ms and day_id = p_day;
  insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank, pham_vi)
  select p_term, t.org_id, v_ms, p_day, x.id, x.rn::smallint, 'doi_clb' from unnest(p_clubs) with ordinality x(id, rn);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_chon', to_jsonb(p_clubs)));
end $$;
revoke all on function app.gui_doi_clb(uuid, uuid, uuid[]) from public;
grant execute on function app.gui_doi_clb(uuid, uuid, uuid[]) to service_role;

drop function if exists public.gui_nguyen_vong_vong2(uuid, uuid, uuid[]);
create or replace function public.gui_nguyen_vong_vong2(p_term uuid, p_day uuid, p_clubs uuid[], p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  w public.round2_window;
  v_ms uuid;
  v_n integer;
  v_hop_le integer;
begin
  if p_pham_vi = 'doi_clb' then return app.gui_doi_clb(p_term, p_day, p_clubs); end if;
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c6('che_do_chi_doc'); end if;
  if p_pham_vi is distinct from 'chua_co_cho'
     or p_day is null or p_clubs is null or coalesce(array_length(p_clubs, 1), 0) > 5 or array_position(p_clubs, null) is not null
     or (select count(distinct x) from unnest(p_clubs) x) <> coalesce(array_length(p_clubs, 1), 0) then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into t from public.term where id = p_term;
  select m.id into v_ms from public.membership m
   where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if t.id is null or v_ms is null then return app.loi_c6('khong_du_quyen'); end if;
  -- khoá chia sẻ hàng cửa: dong_vong_2 (for update) và lần nộp loại trừ nhau, nên không có danh sách nào lọt sau lúc đóng
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho' for share;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'mo' or (w.het_han is not null and w.het_han <= now()) then return app.loi_c6('vong_2_da_dong'); end if;
  if t.phase not in ('PUBLISHED', 'APPEAL') then
    return app.loi_c6('sai_giai_doan_vong_2', jsonb_build_object('giai_doan', t.phase));
  end if;
  if not exists (select 1 from app.vong2_du_dieu_kien(p_term) e where e.membership_id = v_ms and e.day_id = p_day) then
    return app.loi_c6('khong_du_quyen');
  end if;
  v_n := coalesce(array_length(p_clubs, 1), 0);
  select count(*) into v_hop_le from unnest(p_clubs) x(id)
   where exists (select 1 from app.vong2_clb_chon_duoc(p_term, v_ms, p_day) k where k.club_id = x.id);
  if v_hop_le <> v_n then return app.loi_c6('vong_2_clb_khong_hop_le'); end if;
  -- hai lần nộp cùng lúc của cùng một em/buổi (bấm đúp, hai tab) xếp hàng, không đụng ràng buộc duy nhất
  perform pg_advisory_xact_lock(hashtextextended(v_ms::text || p_day::text, 0));
  delete from public.round2_preference where pham_vi = 'chua_co_cho' and membership_id = v_ms and day_id = p_day;
  insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank)
  select p_term, t.org_id, v_ms, p_day, x.id, x.rn::smallint from unnest(p_clubs) with ordinality x(id, rn);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_chon', to_jsonb(p_clubs)));
end $$;

revoke all on function public.vong2_cua_toi(uuid, text), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[], text) from public, anonymous;
grant execute on function public.vong2_cua_toi(uuid, text), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[], text) to authenticated, service_role;

-- ------------------------------------------------------------------ BS2 chua_co_cho: đọc đúng dòng cửa / danh sách của mình
-- (cửa và danh sách nay có thể có thêm dòng doi_clb; mọi kết quả của chua_co_cho giữ nguyên)
create or replace function app.dau_van_tay_vong2(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select coalesce(w.base_run_id::text, '') from public.round2_window w where w.term_id = p_term and w.pham_vi = 'chua_co_cho'),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id)::text as x from app.vong2_du_dieu_kien(p_term) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x from public.round2_preference p
        where p.term_id = p_term and p.pham_vi = 'chua_co_cho') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai)::text as x from app.vong2_chi_tieu(p_term) c) k)
  ), 'UTF8')), 'hex')
$$;

drop function if exists public.vong2_dau_vao(uuid, uuid);
create or replace function public.vong2_dau_vao(p_term uuid, p_user uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb;
  w public.round2_window;
  v_seed integer;
begin
  if p_pham_vi = 'doi_clb' then return app.vong2_dau_vao_doi(p_term, p_user); end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  v_loi := app.kiem_tra_vong2(p_term, p_user);
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho';
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  if v_seed is null then return app.loi_c6('hat_giong_da_khoa'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'seed', v_seed, 'base_run_id', w.base_run_id, 'dau_van_tay', app.dau_van_tay_vong2(p_term),
    'chi_tieu', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'con_lai', c.con_lai) order by c.club_id), '[]'::jsonb)
                   from app.vong2_chi_tieu(p_term) c),
    'du_dieu_kien', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', e.membership_id, 'day_id', e.day_id)
                                               order by e.membership_id, e.day_id), '[]'::jsonb)
                       from app.vong2_du_dieu_kien(p_term) e),
    'nguyen_vong', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', p.membership_id, 'day_id', p.day_id,
                                                                 'club_id', p.club_id, 'rank', p.rank)
                                              order by p.membership_id, p.day_id, p.rank), '[]'::jsonb)
                      from public.round2_preference p where p.term_id = p_term and p.pham_vi = 'chua_co_cho'),
    'so_boc_tham', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', k.membership_id, 'lottery_no', k.lottery_no)
                                              order by k.membership_id), '[]'::jsonb)
                      from (select membership_id, max(lottery_no) as lottery_no from public.allocation_result
                             where run_id = w.base_run_id group by membership_id) k)));
end $$;

-- p_rows: [{membership_id, day_id, club_id|null, rank|null, tier, round, lottery_no, reason, lines}] CHỈ cho (em, buổi) đủ điều kiện.
-- club_id khác null => nằm trong danh sách vòng 2 của em, đúng hạng, CLB còn chỗ; số bốc thăm phải TRÙNG số vòng 1 (cùng STB).
drop function if exists public.ghi_vong_2(uuid, uuid, integer, text, text, jsonb, text);
create or replace function public.ghi_vong_2(p_term uuid, p_user uuid, p_seed integer, p_input_hash text, p_result_hash text,
                                             p_rows jsonb, p_dau_van_tay text, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb;
  t public.term;
  w public.round2_window;
  v_khoa integer;
  v_n integer;
  v_run uuid;
  v_stats jsonb;
  v_dvt text;
begin
  if p_pham_vi = 'doi_clb' then
    return app.ghi_doi_clb(p_term, p_user, p_seed, p_input_hash, p_result_hash, p_rows, p_dau_van_tay);
  end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  v_loi := app.kiem_tra_vong2(p_term, p_user);
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = p_term;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'chua_co_cho' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_khoa from public.term_lottery where term_id = p_term;
  if v_khoa is null or p_seed is distinct from v_khoa then
    return app.loi_c6('hat_giong_da_khoa', jsonb_build_object('cu', v_khoa));
  end if;
  v_dvt := app.dau_van_tay_vong2(p_term);
  if p_dau_van_tay is distinct from v_dvt then return app.loi_c6('du_lieu_da_doi'); end if;
  if (select count(*) from public.allocation_run r where r.term_id = p_term and r.vong = 2 and r.created_at > now() - interval '1 hour') >= 20 then
    return app.loi_c6('qua_nhieu_lan_xep', jsonb_build_object('toi_da', 20));
  end if;
  if p_input_hash is null or p_input_hash !~ '^[0-9a-f]{64}$' or p_result_hash is null or p_result_hash !~ '^[0-9a-f]{64}$'
     or p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 or jsonb_array_length(p_rows) > 60000 then
    return app.loi_c6('du_lieu_sai');
  end if;

  create temporary table if not exists pg_temp.bs2_dong (
    membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text, round_num integer, lottery_no integer,
    reason text, lines jsonb) on commit drop;
  truncate pg_temp.bs2_dong;
  begin
    insert into pg_temp.bs2_dong
    select x.membership_id, x.day_id, x.club_id, x.rank, x.tier, x."round", x.lottery_no, coalesce(x.reason, ''), coalesce(x.lines, '[]'::jsonb)
      from jsonb_to_recordset(p_rows) as x(membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text, "round" integer,
                                           lottery_no integer, reason text, lines jsonb);
  exception when others then
    return app.loi_c6('du_lieu_sai');
  end;
  select count(*) into v_n from pg_temp.bs2_dong;
  -- đúng tập (em, buổi) đủ điều kiện, mỗi cặp một dòng
  if v_n <> (select count(*) from app.vong2_du_dieu_kien(p_term))
     or v_n <> (select count(*) from pg_temp.bs2_dong d join app.vong2_du_dieu_kien(p_term) e
                  on e.membership_id = d.membership_id and e.day_id = d.day_id) then
    return app.loi_c6('du_lieu_sai');
  end if;
  -- CLB phải nằm trong danh sách vòng 2 của em, đúng hạng; không CLB thì không có hạng
  if exists (select 1 from pg_temp.bs2_dong d
              where (d.club_id is null and d.rank is not null)
                 or (d.club_id is not null and not exists (
                       select 1 from public.round2_preference p
                        where p.pham_vi = 'chua_co_cho' and p.membership_id = d.membership_id and p.day_id = d.day_id and p.club_id = d.club_id
                          and p.rank = d.rank))
                 or char_length(d.reason) > 600 or jsonb_typeof(d.lines) <> 'array' or (d.tier is not null and char_length(d.tier) > 32)) then
    return app.loi_c6('du_lieu_sai');
  end if;
  -- không vượt chỗ còn lại
  if exists (select 1 from (select club_id, count(*) n from pg_temp.bs2_dong where club_id is not null group by club_id) g
               left join app.vong2_chi_tieu(p_term) c on c.club_id = g.club_id
              where c.club_id is null or g.n > c.con_lai) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  -- cùng bộ số bốc thăm: số của em trong dòng phải trùng số đã lưu ở vòng 1
  if exists (select 1 from pg_temp.bs2_dong d
              where d.lottery_no is distinct from (select max(k.lottery_no) from public.allocation_result k
                                                    where k.run_id = w.base_run_id and k.membership_id = d.membership_id)) then
    return app.loi_c6('vong_2_stb_lech');
  end if;

  select jsonb_build_object(
           'so_dong', count(*), 'so_hoc_sinh', count(distinct membership_id),
           'da_xep', count(*) filter (where club_id is not null), 'chua_xep', count(*) filter (where club_id is null),
           'nv1', count(*) filter (where rank = 1),
           'ty_le_nv1', case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where rank = 1) / count(*), 1) end)
    into v_stats from pg_temp.bs2_dong;
  insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash, stats, dau_van_tay, created_by, vong, base_run_id, pham_vi)
  values (t.org_id, p_term, p_seed, p_input_hash, p_result_hash, v_stats, v_dvt, p_user, 2, w.base_run_id, 'chua_co_cho')
  returning id into v_run;
  insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines)
  select v_run, p_term, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines from pg_temp.bs2_dong;
  update public.round2_window set run_id = v_run where term_id = p_term and pham_vi = 'chua_co_cho';
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, p_user, 'xep_vong_2', 'term', p_term, null,
          jsonb_build_object('run_id', v_run, 'seed', p_seed, 'input_hash', p_input_hash, 'stats', v_stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', v_run, 'stats', v_stats));
end $$;

create or replace function public.cong_bo_vong_2(p_run uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  w public.round2_window;
  t public.term;
  v_loi jsonb;
  v_n integer;
  v_dat integer;
begin
  select * into r from public.allocation_run where id = p_run and vong = 2;
  if r.id is null then
    return app.loi_c6(case when v_uid is null then 'khong_dang_nhap' else 'khong_du_quyen' end);
  end if;
  if r.pham_vi = 'doi_clb' then return app.cong_bo_doi_clb(r.id); end if;
  v_loi := app.kiem_tra_vong2(r.term_id, v_uid);    -- khoá term, kiểm quyền admin + giai đoạn + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id and pham_vi = 'chua_co_cho' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  if w.run_id is distinct from r.id then return app.loi_c6('khong_phai_lan_moi_nhat'); end if;
  -- khoá các CLB sẽ nhận người (thứ tự id, cùng khoá hàng club với C6 moi_cho_trong) rồi kiểm lại đầu vào và sức chứa
  perform 1 from public.club c where c.id in (select k.club_id from public.allocation_result k where k.run_id = r.id and k.club_id is not null)
    order by c.id for update;
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_vong2(r.term_id) then
    return app.loi_c6('du_lieu_da_doi');
  end if;
  if exists (select 1 from (select club_id, count(*) n from public.allocation_result where run_id = r.id and club_id is not null group by club_id) g
               left join app.vong2_chi_tieu(r.term_id) c on c.club_id = g.club_id
              where c.club_id is null or g.n > c.con_lai) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  select r.term_id, k.membership_id, k.day_id, k.club_id, k.rank, 'vong_2'
    from public.allocation_result k where k.run_id = r.id and k.club_id is not null;
  get diagnostics v_dat = row_count;
  select count(*) into v_n from public.allocation_result where run_id = r.id;
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id where term_id = r.term_id and pham_vi = 'chua_co_cho';
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct m.user_id, t.org_id, 'vong_2_ket_qua',
         jsonb_build_object('term_id', t.id, 'term_name', t.name)
    from public.allocation_result k join public.membership m on m.id = k.membership_id and m.user_id is not null
   where k.run_id = r.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'cong_bo_vong_2', 'term', r.term_id, null,
          jsonb_build_object('run_id', r.id, 'so_dong', v_n, 'da_xep', v_dat, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', r.id, 'da_xep', v_dat, 'so_dong', v_n));
end $$;

-- Kết quả vòng 2 của CHÍNH em (sau khi công bố): mỗi buổi em thuộc diện một dòng, kèm câu lý do của em.
drop function if exists public.vong2_ket_qua_cua_toi(uuid);
create or replace function public.vong2_ket_qua_cua_toi(p_term uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  if p_pham_vi = 'doi_clb' then return app.vong2_ket_qua_doi(p_term); end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    select coalesce(jsonb_agg(jsonb_build_object('day_id', k.day_id, 'club_id', k.club_id, 'rank', k.rank, 'reason', k.reason, 'lines', k.lines)
                              order by k.day_id), '[]'::jsonb)
      from public.round2_window w
      join public.allocation_result k on k.run_id = w.run_id
      join public.membership m on m.id = k.membership_id and m.user_id = v_uid and m.role = 'student'
     where w.term_id = p_term and w.pham_vi = 'chua_co_cho' and w.trang_thai = 'cong_bo'));
end $$;

revoke all on function public.vong2_dau_vao(uuid, uuid, text), public.ghi_vong_2(uuid, uuid, integer, text, text, jsonb, text, text) from public, anonymous, authenticated;
grant execute on function public.vong2_dau_vao(uuid, uuid, text), public.ghi_vong_2(uuid, uuid, integer, text, text, jsonb, text, text) to service_role;
revoke all on function public.cong_bo_vong_2(uuid), public.vong2_ket_qua_cua_toi(uuid, text) from public, anonymous;
grant execute on function public.cong_bo_vong_2(uuid), public.vong2_ket_qua_cua_toi(uuid, text) to authenticated, service_role;

-- Admin: tổng quan vòng 2 (cửa, ai đủ điều kiện, đã nộp, chỗ còn lại từng CLB giới hạn). Không có dòng của từng học sinh.
drop function if exists public.vong2_tong_quan(uuid);
create or replace function public.vong2_tong_quan(p_term uuid, p_pham_vi text default 'chua_co_cho') returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_pham_vi = 'doi_clb' then return app.vong2_tong_quan_doi(p_term); end if;
  if app.uid() is null then return app.loi_c6('khong_dang_nhap'); end if;
  if p_pham_vi is distinct from 'chua_co_cho' then return app.loi_c6('du_lieu_sai'); end if;
  if not public.term_admin(p_term) then return app.loi_c6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'cua', (select jsonb_build_object('trang_thai', w.trang_thai, 'het_han', w.het_han, 'run_id', w.run_id, 'published_at', w.published_at, 'opened_at', w.opened_at)
              from public.round2_window w where w.term_id = p_term and w.pham_vi = 'chua_co_cho'),
    'hoc_sinh', (select count(distinct e.membership_id) from app.vong2_du_dieu_kien(p_term) e),
    'da_nop', (select count(distinct p.membership_id) from public.round2_preference p where p.term_id = p_term and p.pham_vi = 'chua_co_cho'),
    'clb', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'name', k.name, 'day_id', c.day_id, 'suc_chua', c.suc_chua,
                                                         'dang_giu', c.dang_giu, 'loi_moi_mo', c.loi_moi_mo, 'con_lai', c.con_lai)
                                      order by k.name), '[]'::jsonb)
              from app.vong2_chi_tieu(p_term) c join public.club k on k.id = c.club_id)));
end $$;
revoke all on function public.vong2_tong_quan(uuid, text) from public, anonymous;
grant execute on function public.vong2_tong_quan(uuid, text) to authenticated, service_role;

-- ================================================================== L3: xếp thử doi_clb (cùng đường động cơ của BS2)
--  app.dau_van_tay_doi(term)    đầu vào doi_clb: dấu vân tay vòng 1 + cửa (gốc, cho_vang, trần) + ai đủ điều kiện (kèm chỗ hiện tại)
--                               + danh sách đã nộp + chỗ dư/đang giữ/còn người chờ + min_members của mọi CLB.
--  app.vong2_dau_vao_doi        như vong2_dau_vao, thêm chỗ hiện tại, đang giữ, min_members, trần rời CLB (cho bước chặn ở web).
--  app.ghi_doi_clb              như ghi_vong_2; kiểm lại chỗ dư, luật tuyển chọn, trần rời CLB và min_members (chặn = ở lại chỗ cũ).
create or replace function app.dau_van_tay_doi(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  with w as (select * from public.round2_window where term_id = p_term and pham_vi = 'doi_clb')
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select concat_ws(',', w.base_run_id, w.cho_vang, w.tran_roi_clb) from w),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id, e.club_id)::text as x
         from app.vong2_du_dieu_kien_doi(p_term, coalesce((select w.cho_vang from w), false)) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x from public.round2_preference p
        where p.term_id = p_term and p.pham_vi = 'doi_clb') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai, c.dang_giu, c.co_nguoi_cho, k2.min_members)::text as x
         from app.vong2_chi_tieu_doi(p_term) c join public.club k2 on k2.id = c.club_id) k)
  ), 'UTF8')), 'hex')
$$;
revoke all on function app.dau_van_tay_doi(uuid) from public;
grant execute on function app.dau_van_tay_doi(uuid) to service_role;

create or replace function app.vong2_dau_vao_doi(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_doi_clb(p_term, p_user);
  w public.round2_window;
  v_seed integer;
begin
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb';
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  if v_seed is null then return app.loi_c6('hat_giong_da_khoa'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'pham_vi', 'doi_clb', 'seed', v_seed, 'base_run_id', w.base_run_id, 'dau_van_tay', app.dau_van_tay_doi(p_term),
    'tran_roi_clb', w.tran_roi_clb,
    'chi_tieu', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'con_lai', c.con_lai, 'loai', c.loai,
                                                              'dang_giu', c.dang_giu, 'min_members', k.min_members) order by c.club_id), '[]'::jsonb)
                   from app.vong2_chi_tieu_doi(p_term) c join public.club k on k.id = c.club_id),
    'du_dieu_kien', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', e.membership_id, 'day_id', e.day_id, 'club_id', e.club_id)
                                               order by e.membership_id, e.day_id), '[]'::jsonb)
                       from app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e),
    'nguyen_vong', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', p.membership_id, 'day_id', p.day_id,
                                                                 'club_id', p.club_id, 'rank', p.rank)
                                              order by p.membership_id, p.day_id, p.rank), '[]'::jsonb)
                      from public.round2_preference p where p.term_id = p_term and p.pham_vi = 'doi_clb'),
    'so_boc_tham', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', k.membership_id, 'lottery_no', k.lottery_no)
                                              order by k.membership_id), '[]'::jsonb)
                      from (select membership_id, max(lottery_no) as lottery_no from public.allocation_result
                             where run_id = w.base_run_id group by membership_id) k)));
end $$;
revoke all on function app.vong2_dau_vao_doi(uuid, uuid) from public;
grant execute on function app.vong2_dau_vao_doi(uuid, uuid) to service_role;

-- p_rows: [{membership_id, day_id, club_id|null, rank|null, tier, round, lottery_no, reason, lines, chan}] CHỈ cho (em, buổi) đủ điều kiện.
-- club_id null = ở lại chỗ cũ. chan = true: em được động cơ xếp nhưng bị trần rời CLB / min_members chặn (bắt buộc club_id null).
create or replace function app.ghi_doi_clb(p_term uuid, p_user uuid, p_seed integer, p_input_hash text, p_result_hash text,
                                          p_rows jsonb, p_dau_van_tay text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_doi_clb(p_term, p_user);
  t public.term;
  w public.round2_window;
  v_khoa integer;
  v_n integer;
  v_run uuid;
  v_stats jsonb;
  v_dvt text;
begin
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = p_term;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  select seed into v_khoa from public.term_lottery where term_id = p_term;
  if v_khoa is null or p_seed is distinct from v_khoa then
    return app.loi_c6('hat_giong_da_khoa', jsonb_build_object('cu', v_khoa));
  end if;
  v_dvt := app.dau_van_tay_doi(p_term);
  if p_dau_van_tay is distinct from v_dvt then return app.loi_c6('du_lieu_da_doi'); end if;
  if (select count(*) from public.allocation_run r where r.term_id = p_term and r.vong = 2 and r.created_at > now() - interval '1 hour') >= 20 then
    return app.loi_c6('qua_nhieu_lan_xep', jsonb_build_object('toi_da', 20));
  end if;
  if p_input_hash is null or p_input_hash !~ '^[0-9a-f]{64}$' or p_result_hash is null or p_result_hash !~ '^[0-9a-f]{64}$'
     or p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 or jsonb_array_length(p_rows) > 60000 then
    return app.loi_c6('du_lieu_sai');
  end if;

  create temporary table if not exists pg_temp.t15_dong (
    membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text, round_num integer, lottery_no integer,
    reason text, lines jsonb, chan boolean) on commit drop;
  truncate pg_temp.t15_dong;
  create temporary table if not exists pg_temp.t15_dk (membership_id uuid, day_id uuid, club_id uuid) on commit drop;
  truncate pg_temp.t15_dk;
  insert into pg_temp.t15_dk select e.membership_id, e.day_id, e.club_id from app.vong2_du_dieu_kien_doi(p_term, w.cho_vang) e;
  create temporary table if not exists pg_temp.t15_ct (club_id uuid, loai text, con_lai integer, dang_giu integer, min_members integer) on commit drop;
  truncate pg_temp.t15_ct;
  insert into pg_temp.t15_ct select c.club_id, c.loai, c.con_lai, c.dang_giu, k.min_members
    from app.vong2_chi_tieu_doi(p_term) c join public.club k on k.id = c.club_id;
  begin
    insert into pg_temp.t15_dong
    select x.membership_id, x.day_id, x.club_id, x.rank, x.tier, x."round", x.lottery_no, coalesce(x.reason, ''),
           coalesce(x.lines, '[]'::jsonb), coalesce(x.chan, false)
      from jsonb_to_recordset(p_rows) as x(membership_id uuid, day_id uuid, club_id uuid, rank integer, tier text, "round" integer,
                                           lottery_no integer, reason text, lines jsonb, chan boolean);
  exception when others then
    return app.loi_c6('du_lieu_sai');
  end;
  select count(*) into v_n from pg_temp.t15_dong;
  -- đúng tập (em, buổi) đủ điều kiện, mỗi cặp một dòng
  if v_n <> (select count(*) from pg_temp.t15_dk)
     or v_n <> (select count(*) from pg_temp.t15_dong d join pg_temp.t15_dk e on e.membership_id = d.membership_id and e.day_id = d.day_id) then
    return app.loi_c6('du_lieu_sai');
  end if;
  -- CLB phải nằm trong danh sách doi_clb của em, đúng hạng, khác CLB đang học; dòng bị chặn thì ở lại
  if exists (select 1 from pg_temp.t15_dong d join pg_temp.t15_dk e on e.membership_id = d.membership_id and e.day_id = d.day_id
              where (d.club_id is null and d.rank is not null)
                 or (d.chan and d.club_id is not null)
                 or d.club_id is not distinct from e.club_id
                 or (d.club_id is not null and not exists (
                       select 1 from public.round2_preference p
                        where p.pham_vi = 'doi_clb' and p.membership_id = d.membership_id and p.day_id = d.day_id and p.club_id = d.club_id
                          and p.rank = d.rank))
                 or char_length(d.reason) > 600 or jsonb_typeof(d.lines) <> 'array' or (d.tier is not null and char_length(d.tier) > 32)) then
    return app.loi_c6('du_lieu_sai');
  end if;
  -- CLB tuyển chọn: chỉ em đã thi và đạt (luật vòng chính)
  if exists (select 1 from pg_temp.t15_dong d join public.club c on c.id = d.club_id
              where c.type = 'SELECTIVE' and not exists (
                      select 1 from public.score sc join public.challenge ch on ch.id = sc.challenge_id
                       where ch.club_id = c.id and sc.membership_id = d.membership_id and sc.final_score >= ch.pass_mark)) then
    return app.loi_c6('vong_2_clb_khong_hop_le');
  end if;
  -- chỉ chỗ dư: CLB giới hạn không vượt con_lai (0 khi còn người chờ C6); CLB tự do không giới hạn
  if exists (select 1 from (select club_id, count(*) n from pg_temp.t15_dong where club_id is not null group by club_id) g
               left join pg_temp.t15_ct c on c.club_id = g.club_id
              where c.club_id is null or (c.loai <> 'FREE' and g.n > coalesce(c.con_lai, 0))) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  -- trần rời mỗi CLB và min_members của CLB cũ
  if exists (select 1 from (select e.club_id, count(*) n from pg_temp.t15_dong d
                              join pg_temp.t15_dk e on e.membership_id = d.membership_id and e.day_id = d.day_id
                             where d.club_id is not null and e.club_id is not null group by e.club_id) r
               join pg_temp.t15_ct c on c.club_id = r.club_id
              where (w.tran_roi_clb is not null and r.n > w.tran_roi_clb)
                 or (c.min_members is not null and c.dang_giu - r.n < c.min_members)) then
    return app.loi_c6('vong_2_vuot_tran_roi');
  end if;
  -- cùng bộ số bốc thăm với vòng 1
  if exists (select 1 from pg_temp.t15_dong d
              where d.lottery_no is distinct from (select max(k.lottery_no) from public.allocation_result k
                                                    where k.run_id = w.base_run_id and k.membership_id = d.membership_id)) then
    return app.loi_c6('vong_2_stb_lech');
  end if;

  select jsonb_build_object(
           'pham_vi', 'doi_clb',
           'so_dong', count(*), 'so_hoc_sinh', count(distinct d.membership_id),
           'so_xin', count(*) filter (where exists (select 1 from public.round2_preference p where p.pham_vi = 'doi_clb'
                                                      and p.membership_id = d.membership_id and p.day_id = d.day_id)),
           'da_xep', count(*) filter (where d.club_id is not null), 'chua_xep', count(*) filter (where d.club_id is null),
           'bi_chan', count(*) filter (where d.chan),
           'nv1', count(*) filter (where d.rank = 1),
           'ty_le_nv1', case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where d.rank = 1) / count(*), 1) end)
    into v_stats from pg_temp.t15_dong d;
  insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash, stats, dau_van_tay, created_by, vong, base_run_id, pham_vi)
  values (t.org_id, p_term, p_seed, p_input_hash, p_result_hash, v_stats, v_dvt, p_user, 2, w.base_run_id, 'doi_clb')
  returning id into v_run;
  insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines)
  select v_run, p_term, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines from pg_temp.t15_dong;
  update public.round2_window set run_id = v_run where term_id = p_term and pham_vi = 'doi_clb';
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, p_user, 'xep_vong_2', 'term', p_term, null,
          jsonb_build_object('pham_vi', 'doi_clb', 'run_id', v_run, 'seed', p_seed, 'input_hash', p_input_hash, 'stats', v_stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', v_run, 'stats', v_stats));
end $$;
revoke all on function app.ghi_doi_clb(uuid, uuid, integer, text, text, jsonb, text) from public;
grant execute on function app.ghi_doi_clb(uuid, uuid, integer, text, text, jsonb, text) to service_role;

-- Admin: tổng quan doi_clb (cửa, ai đủ điều kiện, đã nộp, chỗ dư từng CLB kể cả CLB tự do, CLB đóng vì còn người chờ).
create or replace function app.vong2_tong_quan_doi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  w public.round2_window;
begin
  if app.uid() is null then return app.loi_c6('khong_dang_nhap'); end if;
  if not public.term_admin(p_term) then return app.loi_c6('khong_du_quyen'); end if;
  select * into w from public.round2_window where term_id = p_term and pham_vi = 'doi_clb';
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'pham_vi', 'doi_clb',
    'moc', (select jsonb_build_object('cong_bo', m.cong_bo, 'mo', m.mo, 'dong', m.dong, 'khao_sat_mo', m.khao_sat_mo) from app.co_hoi_2_moc(p_term) m),
    'cua', case when w.term_id is null then null else jsonb_build_object('trang_thai', w.trang_thai, 'het_han', w.het_han, 'run_id', w.run_id,
             'published_at', w.published_at, 'opened_at', w.opened_at, 'cho_vang', w.cho_vang, 'tran_roi_clb', w.tran_roi_clb) end,
    'hoc_sinh', (select count(distinct e.membership_id) from app.vong2_du_dieu_kien_doi(p_term, coalesce(w.cho_vang, false)) e),
    'da_nop', (select count(distinct p.membership_id) from public.round2_preference p where p.term_id = p_term and p.pham_vi = 'doi_clb'),
    'clb', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'name', k.name, 'day_id', c.day_id, 'loai', c.loai,
                                                         'suc_chua', c.suc_chua, 'dang_giu', c.dang_giu, 'loi_moi_mo', c.loi_moi_mo,
                                                         'co_nguoi_cho', c.co_nguoi_cho, 'con_lai', c.con_lai, 'min_members', k.min_members)
                                      order by k.name), '[]'::jsonb)
              from app.vong2_chi_tieu_doi(p_term) c join public.club k on k.id = c.club_id)));
end $$;
revoke all on function app.vong2_tong_quan_doi(uuid) from public;
grant execute on function app.vong2_tong_quan_doi(uuid) to service_role;

-- ================================================================== L4: công bố doi_clb
-- MỘT giao dịch, khoá theo thứ tự của F1: học kỳ -> hàng membership của người đổi (theo id) -> CLB liên quan (theo id) -> seat_offer.
-- Kiểm lại dấu vân tay đầu vào (khác -> du_lieu_da_doi) và chỗ dư; ghi placement_change 'co_hoi_2'; huỷ mọi lời mời C6 đang mở của người đổi
-- trong học kỳ ('huy'); người đổi không bao giờ được C6 mời nữa (app.c6_ung_vien); mời người chờ vào các chỗ vừa trống (moi_cho_trong);
-- báo học sinh, giáo viên CLB cũ, giáo viên CLB mới, phụ huynh (D5). Phải xong trước khi khảo sát BS1 mở (công bố + 21 ngày).
create or replace function app.cong_bo_doi_clb(p_run uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  w public.round2_window;
  t public.term;
  m record;
  v_loi jsonb;
  v_n integer;
  v_dat integer;
  v_huy integer;
  v_clb uuid;
begin
  select * into r from public.allocation_run where id = p_run and vong = 2 and pham_vi = 'doi_clb';
  if r.id is null then return app.loi_c6(case when v_uid is null then 'khong_dang_nhap' else 'khong_du_quyen' end); end if;
  v_loi := app.kiem_tra_doi_clb(r.term_id, v_uid);         -- khoá term, kiểm quyền admin + MONITORING + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id and pham_vi = 'doi_clb' for update;
  if w.term_id is null then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai <> 'dong' then return app.loi_c6('vong_2_chua_dong'); end if;
  if w.run_id is distinct from r.id then return app.loi_c6('khong_phai_lan_moi_nhat'); end if;
  select * into m from app.co_hoi_2_moc(r.term_id);
  if m.khao_sat_mo is null or now() >= m.khao_sat_mo then
    return app.loi_c6('vong_2_ngoai_cua_so', jsonb_build_object('mo', m.mo, 'dong', m.khao_sat_mo));
  end if;
  -- khoá: membership người đổi, rồi mọi CLB liên quan (mới, cũ, CLB có lời mời mở của họ) theo id
  perform 1 from public.membership mb
   where mb.id in (select k.membership_id from public.allocation_result k where k.run_id = r.id and k.club_id is not null)
   order by mb.id for no key update;
  create temporary table if not exists pg_temp.t15_doi (membership_id uuid, day_id uuid, club_moi uuid, rank integer, club_cu uuid) on commit drop;
  truncate pg_temp.t15_doi;
  insert into pg_temp.t15_doi
  select k.membership_id, k.day_id, k.club_id, k.rank, h.club_id
    from public.allocation_result k
    left join app.cho_hien_tai(r.term_id) h on h.membership_id = k.membership_id and h.day_id = k.day_id
   where k.run_id = r.id and k.club_id is not null;
  perform 1 from public.club c
   where c.id in (select club_moi from pg_temp.t15_doi union select club_cu from pg_temp.t15_doi
                  union select o.club_id from public.seat_offer o
                         where o.term_id = r.term_id and o.trang_thai = 'cho' and o.membership_id in (select membership_id from pg_temp.t15_doi))
   order by c.id for update;
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_doi(r.term_id) then
    return app.loi_c6('du_lieu_da_doi');
  end if;
  if exists (select 1 from (select club_moi, count(*) n from pg_temp.t15_doi group by club_moi) g
               left join app.vong2_chi_tieu_doi(r.term_id) c on c.club_id = g.club_moi
              where c.club_id is null or (c.loai <> 'FREE' and g.n > coalesce(c.con_lai, 0))) then
    return app.loi_c6('vong_2_vuot_cho');
  end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  select r.term_id, d.membership_id, d.day_id, d.club_moi, d.rank, 'co_hoi_2' from pg_temp.t15_doi d order by d.membership_id, d.day_id;
  get diagnostics v_dat = row_count;
  -- người đổi rời mọi danh sách chờ của học kỳ: huỷ lời mời đang mở (người đổi không còn là ứng viên C6, xem app.c6_ung_vien)
  create temporary table if not exists pg_temp.t15_huy (club_id uuid) on commit drop;
  truncate pg_temp.t15_huy;
  with x as (
    update public.seat_offer o set trang_thai = 'huy', tra_loi_luc = clock_timestamp()
     where o.term_id = r.term_id and o.trang_thai = 'cho' and o.membership_id in (select membership_id from pg_temp.t15_doi)
    returning o.id, o.club_id, o.membership_id)
  insert into pg_temp.t15_huy select x.club_id from x;
  get diagnostics v_huy = row_count;
  -- chỗ vừa trống (CLB cũ, CLB có lời mời vừa huỷ) mời ngay người chờ kế tiếp, cùng giao dịch, theo thứ tự id
  for v_clb in
    select x.club_id from (select club_cu as club_id from pg_temp.t15_doi where club_cu is not null union select club_id from pg_temp.t15_huy) x
     order by 1
  loop
    perform app.moi_cho_trong(v_clb);
  end loop;
  select count(*) into v_n from public.allocation_result where run_id = r.id;
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id
   where term_id = r.term_id and pham_vi = 'doi_clb';
  -- học sinh đã xin: kết quả (đổi hay ở lại)
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct on (mb.user_id) mb.user_id, t.org_id, 'co_hoi_2_ket_qua',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'da_doi', d.club_moi is not null, 'club_name', c.name)
    from public.round2_preference p
    join public.membership mb on mb.id = p.membership_id and mb.user_id is not null
    left join pg_temp.t15_doi d on d.membership_id = p.membership_id and d.day_id = p.day_id
    left join public.club c on c.id = d.club_moi
   where p.term_id = r.term_id and p.pham_vi = 'doi_clb'
   order by mb.user_id, (d.club_moi is null);
  -- giáo viên CLB cũ và CLB mới: số em rời / đến
  insert into public.notification (user_id, org_id, kind, payload)
  select s.user_id, t.org_id, 'co_hoi_2_roi_clb', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'so_em', g.n)
    from (select club_cu, count(*) n from pg_temp.t15_doi where club_cu is not null group by club_cu) g
    join public.club c on c.id = g.club_cu
    join public.club_staff s on s.club_id = g.club_cu;
  insert into public.notification (user_id, org_id, kind, payload)
  select s.user_id, t.org_id, 'co_hoi_2_vao_clb', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'so_em', g.n)
    from (select club_moi, count(*) n from pg_temp.t15_doi group by club_moi) g
    join public.club c on c.id = g.club_moi
    join public.club_staff s on s.club_id = g.club_moi;
  -- phụ huynh đã liên kết (D5): con đổi sang CLB mới
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct gl.parent_user_id, t.org_id, 'co_hoi_2_con', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name)
    from pg_temp.t15_doi d
    join public.membership mb on mb.id = d.membership_id
    join public.guardian_link gl on gl.student_user_id = mb.user_id and gl.org_id = t.org_id and gl.verified_at is not null
    join public.club c on c.id = d.club_moi;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'cong_bo_vong_2', 'term', r.term_id, null,
          jsonb_build_object('pham_vi', 'doi_clb', 'run_id', r.id, 'so_dong', v_n, 'da_xep', v_dat, 'huy_loi_moi', v_huy, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('run_id', r.id, 'da_xep', v_dat, 'so_dong', v_n, 'huy_loi_moi', v_huy));
end $$;
revoke all on function app.cong_bo_doi_clb(uuid) from public;
grant execute on function app.cong_bo_doi_clb(uuid) to service_role;

-- Kết quả doi_clb của CHÍNH em (sau công bố): mỗi buổi em đã nộp danh sách một dòng (đổi sang CLB nào, hay ở lại chỗ cũ).
create or replace function app.vong2_ket_qua_doi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    select coalesce(jsonb_agg(jsonb_build_object('day_id', k.day_id, 'club_id', k.club_id, 'club_name', c.name, 'rank', k.rank,
                                                  'reason', k.reason) order by k.day_id), '[]'::jsonb)
      from public.round2_window w
      join public.allocation_result k on k.run_id = w.run_id
      join public.membership m on m.id = k.membership_id and m.user_id = v_uid and m.role = 'student'
      left join public.club c on c.id = k.club_id
     where w.term_id = p_term and w.pham_vi = 'doi_clb' and w.trang_thai = 'cong_bo'
       and exists (select 1 from public.round2_preference p where p.pham_vi = 'doi_clb' and p.membership_id = k.membership_id
                                                             and p.day_id = k.day_id)));
end $$;
revoke all on function app.vong2_ket_qua_doi(uuid) from public;
grant execute on function app.vong2_ket_qua_doi(uuid) to service_role;
