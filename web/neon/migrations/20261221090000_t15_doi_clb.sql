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
