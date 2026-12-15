-- BS2: vòng 2 cho học sinh CHƯA CÓ CLB (sau khi kết quả vòng 1 đã công bố).
--
-- Luồng: admin mở vòng 2 -> học sinh chưa có chỗ nộp danh sách mới (chỉ CLB còn chỗ) -> admin đóng -> xếp thử trên sức chứa còn lại
-- (cùng hạt giống đã khoá, cùng bộ số bốc thăm, cùng điểm) -> xem trước -> công bố. Công bố = ghi `placement_change` (ly_do
-- 'vong_2') nên C2/C5/C6 tự thấy chỗ mới; lần xếp vòng 1 KHÔNG bao giờ bị sửa (chỗ vòng 1 cố định).
--
-- Bất biến:
--  * Chỗ vòng 1 cố định: vòng 2 chỉ lấy chỗ TRỐNG (sức chứa - đang giữ - lời mời C6 đang mở), không đổi chỗ ai đang có.
--  * Độ ưu tiên KHÔNG dùng kết quả vòng 1 hay hạng nguyện vọng: cùng điểm, cùng hạt giống khoá `term_lottery`, cùng bộ số bốc thăm
--    (đã có trong allocation_result.lottery_no, động cơ kiểm lại trước khi ghi).
--  * Mỗi lần xếp vòng 2 là MỘT dòng `allocation_run` mới (vong = 2, base_run_id = lần vòng 1 đã chọn); không UPDATE dòng nào của lịch sử.
--    Lần vòng 2 không bao giờ có `chosen_at` (ràng buộc): "đã công bố" nằm ở `round2_window`.
--  * Phạm vi mặc định `chua_co_cho`: chỉ em không có chỗ ở lần xếp vòng 1 VÀ hiện cũng không có chỗ. Em đã nhận chỗ ngoài nguyện vọng
--    (CLB tự do) hay em tự trả chỗ KHÔNG nằm trong phạm vi (cần Truong quyết, xem PR).
--
--  app.vong2_du_dieu_kien(term)   (membership, buổi) đủ điều kiện nộp vòng 2.
--  app.vong2_chi_tieu(term)       mỗi CLB giới hạn: sức chứa, đang giữ, lời mời mở, còn lại.
--  public.mo_vong_2 / dong_vong_2 admin mở (hoặc mở lại khi đang đóng) / đóng cửa nhận danh sách.
-- Trả {ok, data, errors}; thông báo nằm ở web/messages, mã lỗi ở đây.

-- ------------------------------------------------------------------ lịch sử xếp: nhãn vòng
alter table public.allocation_run add column if not exists vong smallint not null default 1;
alter table public.allocation_run add column if not exists base_run_id uuid references public.allocation_run (id) on delete cascade;
alter table public.allocation_run drop constraint if exists allocation_run_vong_check;
alter table public.allocation_run add constraint allocation_run_vong_check check (vong in (1, 2));
alter table public.allocation_run drop constraint if exists allocation_run_vong_cho_check;
alter table public.allocation_run add constraint allocation_run_vong_cho_check
  check ((vong = 1 and base_run_id is null) or (vong = 2 and base_run_id is not null and chosen_at is null));
create index if not exists allocation_run_vong_idx on public.allocation_run (term_id, vong, created_at desc);

-- chỗ mới do vòng 2 ghi vào cùng sổ đổi chỗ (chỉ-thêm) của C6
alter table public.placement_change drop constraint if exists placement_change_ly_do_check;
alter table public.placement_change add constraint placement_change_ly_do_check
  check (ly_do in ('nhan_loi_moi', 'tra_cho', 'vang', 'vong_2'));   -- 'vang' do D6 thêm; giữ nguyên các giá trị cũ

-- ------------------------------------------------------------------ cửa vòng 2 của học kỳ
create table if not exists public.round2_window (
  term_id      uuid primary key references public.term (id) on delete cascade,
  org_id       uuid not null references public.organization (id) on delete cascade,
  trang_thai   text not null default 'mo' check (trang_thai in ('mo', 'dong', 'cong_bo')),
  pham_vi      text not null default 'chua_co_cho' check (pham_vi = 'chua_co_cho'),
  base_run_id  uuid not null references public.allocation_run (id),
  het_han      timestamptz,                          -- null: admin tự đóng
  opened_by    uuid,                                 -- không khoá ngoại: dấu vết sống sót khi xoá tài khoản
  opened_at    timestamptz not null default clock_timestamp(),
  closed_at    timestamptz,
  run_id       uuid references public.allocation_run (id),   -- lần xếp vòng 2 mới nhất (xem trước) / đã công bố
  published_at timestamptz,
  check ((trang_thai = 'cong_bo') = (published_at is not null and run_id is not null))
);

create table if not exists public.round2_preference (
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  day_id        uuid not null references public.session_day (id) on delete cascade,
  club_id       uuid not null references public.club (id) on delete cascade,
  rank          smallint not null check (rank between 1 and 5),
  created_at    timestamptz not null default clock_timestamp(),
  primary key (membership_id, day_id, club_id),
  unique (membership_id, day_id, rank)
);
create index if not exists round2_preference_term_idx on public.round2_preference (term_id, day_id, club_id);

alter table public.round2_window enable row level security;
alter table public.round2_preference enable row level security;
drop policy if exists round2_window_select on public.round2_window;
create policy round2_window_select on public.round2_window for select to authenticated
  using (public.term_admin(term_id));
drop policy if exists round2_preference_select on public.round2_preference;
create policy round2_preference_select on public.round2_preference for select to authenticated
  using (public.term_admin(term_id)
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));
revoke all on public.round2_window, public.round2_preference from anonymous, authenticated;
grant select on public.round2_window, public.round2_preference to authenticated;
grant all on public.round2_window, public.round2_preference to service_role;
select app.gan_chan_chi_doc('public.round2_window');
select app.gan_chan_chi_doc('public.round2_preference');

-- ------------------------------------------------------------------ ai đủ điều kiện
-- Không có chỗ ở lần vòng 1 đã chọn VÀ hiện cũng không có chỗ, và không đang giữ lời mời C6 mở. Em từng có chỗ rồi tự trả (tra_cho) KHÔNG vào đây.
create or replace function app.vong2_du_dieu_kien(p_term uuid)
returns table (membership_id uuid, day_id uuid)
language sql stable security definer set search_path = ''
as $$
  select h.membership_id, h.day_id
    from app.cho_hien_tai(p_term) h
    join public.allocation_run r on r.term_id = p_term and r.chosen_at is not null and r.vong = 1
    join public.allocation_result k on k.run_id = r.id and k.membership_id = h.membership_id and k.day_id = h.day_id
    join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active'
   where h.club_id is null and k.club_id is null
     and not exists (select 1 from public.seat_offer o where o.term_id = p_term and o.membership_id = h.membership_id
                        and o.day_id = h.day_id and o.trang_thai = 'cho')   -- đang có lời mời C6 mở thì để C6 lo, không chen vòng 2
$$;
revoke all on function app.vong2_du_dieu_kien(uuid) from public;
grant execute on function app.vong2_du_dieu_kien(uuid) to service_role;

-- ------------------------------------------------------------------ sức chứa còn lại
-- CLB tự do (không giới hạn) và CLB chưa duyệt không vào đây. Cùng công thức C6 `moi_cho_trong`: sức chứa - đang giữ - lời mời mở.
create or replace function app.vong2_chi_tieu(p_term uuid)
returns table (club_id uuid, day_id uuid, suc_chua integer, dang_giu integer, loi_moi_mo integer, con_lai integer)
language sql stable security definer set search_path = ''
as $$
  with giu as (select h.club_id, count(*)::integer as n from app.cho_hien_tai(p_term) h where h.club_id is not null group by h.club_id),
       moi as (select o.club_id, count(*)::integer as n from public.seat_offer o where o.term_id = p_term and o.trang_thai = 'cho' group by o.club_id)
  select c.id, c.day_id, c.capacity, coalesce(g.n, 0), coalesce(m.n, 0),
         greatest(0, c.capacity - coalesce(g.n, 0) - coalesce(m.n, 0))
    from public.club c
    left join giu g on g.club_id = c.id
    left join moi m on m.club_id = c.id
   where c.term_id = p_term and c.type <> 'FREE' and c.capacity is not null and c.approved
$$;
revoke all on function app.vong2_chi_tieu(uuid) from public;
grant execute on function app.vong2_chi_tieu(uuid) to service_role;

-- ------------------------------------------------------------------ kiểm tra chung cho hàm admin
-- Trả lỗi (jsonb) hoặc null. Khoá hàng term TRƯỚC (cùng thứ tự với ghi_lan_xep), rồi đọc lại giai đoạn.
create or replace function app.kiem_tra_vong2(p_term uuid, p_user uuid, p_them_monitoring boolean default false) returns jsonb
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
  if t.phase not in ('PUBLISHED', 'APPEAL') and not (p_them_monitoring and t.phase = 'MONITORING') then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $$;
revoke all on function app.kiem_tra_vong2(uuid, uuid, boolean) from public;
grant execute on function app.kiem_tra_vong2(uuid, uuid, boolean) to service_role;

-- ------------------------------------------------------------------ mở / đóng vòng 2 (admin)
create or replace function public.mo_vong_2(p_term uuid, p_het_han timestamptz default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_loi jsonb := app.kiem_tra_vong2(p_term, v_uid);
  t public.term;
  w public.round2_window;
  v_base uuid;
  v_hs integer;
  v_cho integer;
  v_co boolean;
begin
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into t from public.term where id = p_term;
  if p_het_han is not null and p_het_han <= now() then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into w from public.round2_window where term_id = p_term;
  v_co := found;
  if v_co and w.trang_thai = 'mo' then
    return app.loi_c6('vong_2_da_mo');
  end if;
  if v_co and w.trang_thai = 'cong_bo' then
    return app.loi_c6('vong_2_da_cong_bo');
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
    update public.round2_window set trang_thai = 'mo', het_han = p_het_han, closed_at = null where term_id = p_term;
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

create or replace function public.dong_vong_2(p_term uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_loi jsonb := app.kiem_tra_vong2(p_term, v_uid, true);
  w public.round2_window;
  v_nop integer;
begin
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term for update;
  if not found then return app.loi_c6('vong_2_chua_mo'); end if;
  if w.trang_thai = 'cong_bo' then return app.loi_c6('vong_2_da_cong_bo'); end if;
  if w.trang_thai = 'dong' then return app.loi_c6('vong_2_da_dong'); end if;
  update public.round2_window set trang_thai = 'dong', closed_at = clock_timestamp() where term_id = p_term;
  select count(distinct membership_id) into v_nop from public.round2_preference where term_id = p_term;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (w.org_id, v_uid, 'dong_vong_2', 'term', p_term, null, jsonb_build_object('da_nop', v_nop));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_nop', v_nop));
end $$;

revoke all on function public.mo_vong_2(uuid, timestamptz), public.dong_vong_2(uuid) from public, anonymous;
grant execute on function public.mo_vong_2(uuid, timestamptz), public.dong_vong_2(uuid) to authenticated, service_role;

-- ================================================================== L2: học sinh nộp danh sách vòng 2
-- Cửa đang mở thật sự = trang_thai 'mo' và chưa quá het_han. Em chỉ chọn CLB giới hạn còn chỗ ở CHÍNH buổi em chưa có chỗ,
-- tối đa 5 CLB theo thứ tự. CLB tuyển chọn chỉ hiện cho em đã có điểm thử thách của CLB đó (không có điểm thì không xếp được).
create or replace function app.vong2_clb_chon_duoc(p_term uuid, p_ms uuid, p_day uuid)
returns table (club_id uuid, name text, type text)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, c.type
    from app.vong2_chi_tieu(p_term) k
    join public.club c on c.id = k.club_id
   where k.day_id = p_day and k.con_lai > 0
     and (c.type <> 'SELECTIVE' or exists (
            select 1 from public.score sc join public.challenge ch on ch.id = sc.challenge_id
             where ch.club_id = c.id and sc.membership_id = p_ms))
$$;
revoke all on function app.vong2_clb_chon_duoc(uuid, uuid, uuid) from public;
grant execute on function app.vong2_clb_chon_duoc(uuid, uuid, uuid) to service_role;

create or replace function public.vong2_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  w public.round2_window;
  t public.term;
  v_ngay jsonb;
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  select * into t from public.term where id = p_term;
  select * into w from public.round2_window where term_id = p_term;
  if t.id is null or w.term_id is null
     or not exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active') then
    return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'day_id', d.id, 'label', d.label,
           'clb', (select coalesce(jsonb_agg(jsonb_build_object('id', x.club_id, 'name', x.name, 'type', x.type) order by x.name), '[]'::jsonb)
                     from app.vong2_clb_chon_duoc(p_term, e.membership_id, d.id) x),
           'da_chon', (select coalesce(jsonb_agg(p.club_id order by p.rank), '[]'::jsonb)
                         from public.round2_preference p where p.membership_id = e.membership_id and p.day_id = d.id))
         order by d.label), '[]'::jsonb)
    into v_ngay
    from app.vong2_du_dieu_kien(p_term) e
    join public.membership m on m.id = e.membership_id and m.user_id = v_uid
    join public.session_day d on d.id = e.day_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'trang_thai', w.trang_thai, 'het_han', w.het_han, 'toi_da', 5,
    'dang_mo', (w.trang_thai = 'mo' and (w.het_han is null or w.het_han > now())), 'ngay', v_ngay));
end $$;

create or replace function public.gui_nguyen_vong_vong2(p_term uuid, p_day uuid, p_clubs uuid[]) returns jsonb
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
  if p_day is null or p_clubs is null or coalesce(array_length(p_clubs, 1), 0) > 5 or array_position(p_clubs, null) is not null
     or (select count(distinct x) from unnest(p_clubs) x) <> coalesce(array_length(p_clubs, 1), 0) then
    return app.loi_c6('du_lieu_sai');
  end if;
  select * into t from public.term where id = p_term;
  select m.id into v_ms from public.membership m
   where m.org_id = t.org_id and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if t.id is null or v_ms is null then return app.loi_c6('khong_du_quyen'); end if;
  -- khoá chia sẻ hàng cửa: dong_vong_2 (for update) và lần nộp loại trừ nhau, nên không có danh sách nào lọt sau lúc đóng
  select * into w from public.round2_window where term_id = p_term for share;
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
  delete from public.round2_preference where membership_id = v_ms and day_id = p_day;
  insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank)
  select p_term, t.org_id, v_ms, p_day, x.id, x.rn::smallint from unnest(p_clubs) with ordinality x(id, rn);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_chon', to_jsonb(p_clubs)));
end $$;

revoke all on function public.vong2_cua_toi(uuid), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[]) from public, anonymous;
grant execute on function public.vong2_cua_toi(uuid), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[]) to authenticated, service_role;
