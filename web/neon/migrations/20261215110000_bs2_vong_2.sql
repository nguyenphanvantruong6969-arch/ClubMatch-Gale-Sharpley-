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
    'dang_mo', (w.trang_thai = 'mo' and t.phase in ('PUBLISHED', 'APPEAL') and (w.het_han is null or w.het_han > now())), 'ngay', v_ngay));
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
  -- hai lần nộp cùng lúc của cùng một em/buổi (bấm đúp, hai tab) xếp hàng, không đụng ràng buộc duy nhất
  perform pg_advisory_xact_lock(hashtextextended(v_ms::text || p_day::text, 0));
  delete from public.round2_preference where membership_id = v_ms and day_id = p_day;
  insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank)
  select p_term, t.org_id, v_ms, p_day, x.id, x.rn::smallint from unnest(p_clubs) with ordinality x(id, rn);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_chon', to_jsonb(p_clubs)));
end $$;

revoke all on function public.vong2_cua_toi(uuid), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[]) from public, anonymous;
grant execute on function public.vong2_cua_toi(uuid), public.gui_nguyen_vong_vong2(uuid, uuid, uuid[]) to authenticated, service_role;

-- ================================================================== L3: admin xếp vòng 2, xem trước, công bố
--  app.dau_van_tay_vong2(term)     dấu vân tay đầu vào vòng 2: dấu vân tay vòng 1 + ai đủ điều kiện + danh sách đã nộp + chỗ còn lại.
--  public.vong2_dau_vao(term,user) (service_role) hạt giống + dấu vân tay + chỗ còn lại + người đủ điều kiện + danh sách + số bốc thăm vòng 1,
--                                  đọc MỘT lần để động cơ và dấu vân tay khớp nhau.
--  public.ghi_vong_2(...)          (service_role) ghi MỘT lần xếp vòng 2 (dòng allocation_run mới, vong = 2) trong một giao dịch.
--  public.cong_bo_vong_2(run)      admin: công bố lần xếp vòng 2 mới nhất -> placement_change 'vong_2' (chỗ mới), khoá CLB, báo học sinh.
--  public.vong2_ket_qua_cua_toi    học sinh: kết quả vòng 2 của chính mình (sau công bố).
create or replace function app.dau_van_tay_vong2(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    app.dau_van_tay_xep(p_term),
    (select coalesce(w.base_run_id::text, '') from public.round2_window w where w.term_id = p_term),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(e.membership_id, e.day_id)::text as x from app.vong2_du_dieu_kien(p_term) e) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.membership_id, p.day_id, p.club_id, p.rank)::text as x from public.round2_preference p where p.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.club_id, c.con_lai)::text as x from app.vong2_chi_tieu(p_term) c) k)
  ), 'UTF8')), 'hex')
$$;
revoke all on function app.dau_van_tay_vong2(uuid) from public;
grant execute on function app.dau_van_tay_vong2(uuid) to service_role;

create or replace function public.vong2_dau_vao(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_vong2(p_term, p_user);
  w public.round2_window;
  v_seed integer;
begin
  if v_loi is not null then
    return app.loi_c6(v_loi ->> 'code', v_loi -> 'params');
  end if;
  select * into w from public.round2_window where term_id = p_term;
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
                      from public.round2_preference p where p.term_id = p_term),
    'so_boc_tham', (select coalesce(jsonb_agg(jsonb_build_object('membership_id', k.membership_id, 'lottery_no', k.lottery_no)
                                              order by k.membership_id), '[]'::jsonb)
                      from (select membership_id, max(lottery_no) as lottery_no from public.allocation_result
                             where run_id = w.base_run_id group by membership_id) k)));
end $$;

-- p_rows: [{membership_id, day_id, club_id|null, rank|null, tier, round, lottery_no, reason, lines}] CHỈ cho (em, buổi) đủ điều kiện.
-- club_id khác null => nằm trong danh sách vòng 2 của em, đúng hạng, CLB còn chỗ; số bốc thăm phải TRÙNG số vòng 1 (cùng STB).
create or replace function public.ghi_vong_2(p_term uuid, p_user uuid, p_seed integer, p_input_hash text, p_result_hash text,
                                             p_rows jsonb, p_dau_van_tay text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_vong2(p_term, p_user);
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
  select * into w from public.round2_window where term_id = p_term for update;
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
                        where p.membership_id = d.membership_id and p.day_id = d.day_id and p.club_id = d.club_id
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
  insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash, stats, dau_van_tay, created_by, vong, base_run_id)
  values (t.org_id, p_term, p_seed, p_input_hash, p_result_hash, v_stats, v_dvt, p_user, 2, w.base_run_id)
  returning id into v_run;
  insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines)
  select v_run, p_term, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines from pg_temp.bs2_dong;
  update public.round2_window set run_id = v_run where term_id = p_term;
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
  v_loi := app.kiem_tra_vong2(r.term_id, v_uid);    -- khoá term, kiểm quyền admin + giai đoạn + chế độ chỉ đọc
  if v_loi is not null then return app.loi_c6(v_loi ->> 'code', v_loi -> 'params'); end if;
  select * into t from public.term where id = r.term_id;
  select * into w from public.round2_window where term_id = r.term_id for update;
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
  update public.round2_window set trang_thai = 'cong_bo', published_at = clock_timestamp(), run_id = r.id where term_id = r.term_id;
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
create or replace function public.vong2_ket_qua_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_c6('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    select coalesce(jsonb_agg(jsonb_build_object('day_id', k.day_id, 'club_id', k.club_id, 'rank', k.rank, 'reason', k.reason, 'lines', k.lines)
                              order by k.day_id), '[]'::jsonb)
      from public.round2_window w
      join public.allocation_result k on k.run_id = w.run_id
      join public.membership m on m.id = k.membership_id and m.user_id = v_uid and m.role = 'student'
     where w.term_id = p_term and w.trang_thai = 'cong_bo'));
end $$;

revoke all on function public.vong2_dau_vao(uuid, uuid), public.ghi_vong_2(uuid, uuid, integer, text, text, jsonb, text) from public, anonymous, authenticated;
grant execute on function public.vong2_dau_vao(uuid, uuid), public.ghi_vong_2(uuid, uuid, integer, text, text, jsonb, text) to service_role;
revoke all on function public.cong_bo_vong_2(uuid), public.vong2_ket_qua_cua_toi(uuid) from public, anonymous;
grant execute on function public.cong_bo_vong_2(uuid), public.vong2_ket_qua_cua_toi(uuid) to authenticated, service_role;

-- Admin: tổng quan vòng 2 (cửa, ai đủ điều kiện, đã nộp, chỗ còn lại từng CLB giới hạn). Không có dòng của từng học sinh.
create or replace function public.vong2_tong_quan(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null then return app.loi_c6('khong_dang_nhap'); end if;
  if not public.term_admin(p_term) then return app.loi_c6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'cua', (select jsonb_build_object('trang_thai', w.trang_thai, 'het_han', w.het_han, 'run_id', w.run_id, 'published_at', w.published_at, 'opened_at', w.opened_at)
              from public.round2_window w where w.term_id = p_term),
    'hoc_sinh', (select count(distinct e.membership_id) from app.vong2_du_dieu_kien(p_term) e),
    'da_nop', (select count(distinct p.membership_id) from public.round2_preference p where p.term_id = p_term),
    'clb', (select coalesce(jsonb_agg(jsonb_build_object('club_id', c.club_id, 'name', k.name, 'day_id', c.day_id, 'suc_chua', c.suc_chua,
                                                         'dang_giu', c.dang_giu, 'loi_moi_mo', c.loi_moi_mo, 'con_lai', c.con_lai)
                                      order by k.name), '[]'::jsonb)
              from app.vong2_chi_tieu(p_term) c join public.club k on k.id = c.club_id)));
end $$;
revoke all on function public.vong2_tong_quan(uuid) from public, anonymous;
grant execute on function public.vong2_tong_quan(uuid) to authenticated, service_role;
