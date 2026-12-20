-- BS1: khảo sát tuần 3. Ba tuần sau khi công bố kết quả, mỗi học sinh có chỗ trả lời ngắn về CLB em THỰC SỰ đang học.
--
-- Cửa sổ (hằng số, một nơi duy nhất là app.khao_sat_cua_so; bản TypeScript ở web/src/lib/phan_bo/khao_sat.ts phải khớp):
--   mở  = lúc công bố + 21 ngày;  đóng = lúc mở + 14 ngày (tức công bố + 35 ngày).
--   "Lúc công bố" = lần ĐẦU học kỳ chuyển sang PUBLISHED, đọc từ audit_log (phase_changed_at đổi mỗi lần sang APPEAL/MONITORING nên không dùng).
--
--  khao_sat_tuan3            mỗi (học kỳ, học sinh, CLB) một dòng: hai_long 1..5, chon_lai có/không, nhan_xet tùy chọn ≤ 300 ký tự.
--                            Học sinh chỉ đọc dòng của mình; không ai ghi thẳng (chỉ qua gui_khao_sat). DỮ LIỆU THẬT, không mô phỏng,
--                            và KHÔNG BAO GIỜ đi vào ưu tiên xếp (quy tắc 2: ưu tiên không phụ thuộc kết quả/nguyện vọng trước).
--  khao_sat_cua_toi(term)    học sinh: trạng thái cửa sổ + các CLB em đang học (theo app.cho_hien_tai, tính cả đổi chỗ sau công bố) + câu trả lời cũ.
--  gui_khao_sat(...)         học sinh: trả lời cho CLB em đang học khi cửa sổ mở. Trả lời lần đầu tạo dòng; còn mở thì sửa được.
--  thong_ke_khao_sat(term)   admin của trường (và platform admin): chỉ tổng hợp. Dưới 5 câu trả lời thì KHÔNG trả điểm/phân bố.
--                            Lời nhận xét không bao giờ được trả ra, chỉ đếm số em có viết.
--  thong_ke_khao_sat_clb(c)  admin / người phụ trách CLB: tổng hợp của MỘT CLB, cùng ngưỡng 5.
--  app.tao_nhac_khao_sat     một thông báo `khao_sat_tuan3` mỗi học sinh mỗi học kỳ khi cửa sổ mở mà em còn CLB chưa trả lời
--                            (tạo lười khi em mở chuông, giống nhắc hạn của B2).

create table if not exists public.khao_sat_tuan3 (
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  club_id       uuid not null references public.club (id) on delete cascade,
  hai_long      smallint not null check (hai_long between 1 and 5),
  chon_lai      boolean not null,
  nhan_xet      text check (nhan_xet is null or char_length(nhan_xet) between 1 and 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (term_id, membership_id, club_id)
);
create index if not exists khao_sat_tuan3_clb_idx on public.khao_sat_tuan3 (club_id);

alter table public.khao_sat_tuan3 enable row level security;
drop policy if exists khao_sat_tuan3_select on public.khao_sat_tuan3;
create policy khao_sat_tuan3_select on public.khao_sat_tuan3 for select to authenticated
  using (exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
revoke all on public.khao_sat_tuan3 from anonymous, authenticated;
grant select on public.khao_sat_tuan3 to authenticated;
grant all on public.khao_sat_tuan3 to service_role;
select app.gan_chan_chi_doc('public.khao_sat_tuan3');

-- ------------------------------------------------------------------ cửa sổ
create or replace function app.khao_sat_cua_so(p_term uuid)
returns table (cong_bo timestamptz, mo timestamptz, dong timestamptz)
language sql stable security definer set search_path = ''
as $$
  select x.cong_bo, x.cong_bo + interval '21 days', x.cong_bo + interval '21 days' + interval '14 days'
    from (select min(a.at) as cong_bo
            from public.audit_log a
           where a.action = 'chuyen_giai_doan' and a.entity = 'term' and a.entity_id = p_term
             and a.after ->> 'phase' = 'PUBLISHED') x
$$;

-- 'chua_cong_bo' | 'chua_mo' | 'dang_mo' | 'da_dong'
create or replace function app.khao_sat_trang_thai(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select case
           when t.id is null or w.cong_bo is null or t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then
             case when w.cong_bo is not null and t.phase = 'ARCHIVED' then 'da_dong' else 'chua_cong_bo' end
           when now() < w.mo then 'chua_mo'
           when now() < w.dong then 'dang_mo'
           else 'da_dong'
         end
    from (select 1) one
    left join public.term t on t.id = p_term
    left join lateral app.khao_sat_cua_so(p_term) w on true
$$;
revoke all on function app.khao_sat_cua_so(uuid), app.khao_sat_trang_thai(uuid) from public;
grant execute on function app.khao_sat_cua_so(uuid), app.khao_sat_trang_thai(uuid) to service_role;

create or replace function app.loi_bs1(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_bs1(text, jsonb) from public;
grant execute on function app.loi_bs1(text, jsonb) to authenticated, service_role;

-- học sinh hoạt động của học kỳ (null nếu không phải)
create or replace function app.khao_sat_hoc_sinh(p_term uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.id from public.membership m join public.term t on t.org_id = m.org_id
   where t.id = p_term and m.user_id = app.uid() and m.role = 'student' and m.status = 'active'
   limit 1
$$;
revoke all on function app.khao_sat_hoc_sinh(uuid) from public;
grant execute on function app.khao_sat_hoc_sinh(uuid) to service_role;

-- ------------------------------------------------------------------ học sinh xem
create or replace function public.khao_sat_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ms uuid;
  v_tt text;
  v_w  record;
  v_clb jsonb;
begin
  if app.uid() is null then
    return app.loi_bs1('khong_dang_nhap');
  end if;
  v_ms := app.khao_sat_hoc_sinh(p_term);
  if v_ms is null then
    return app.loi_bs1('khong_du_quyen');
  end if;
  v_tt := app.khao_sat_trang_thai(p_term);
  select * into v_w from app.khao_sat_cua_so(p_term);
  select coalesce(jsonb_agg(jsonb_build_object(
           'club_id', c.id, 'ten', c.name, 'da_tra_loi', k.club_id is not null,
           'hai_long', k.hai_long, 'chon_lai', k.chon_lai, 'nhan_xet', k.nhan_xet) order by c.name, c.id), '[]'::jsonb)
    into v_clb
    from (select distinct h.club_id from app.cho_hien_tai(p_term) h where h.membership_id = v_ms and h.club_id is not null) s
    join public.club c on c.id = s.club_id
    left join public.khao_sat_tuan3 k on k.term_id = p_term and k.membership_id = v_ms and k.club_id = c.id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'trang_thai', v_tt, 'mo', v_w.mo, 'dong', v_w.dong, 'clb', v_clb));
end $$;

-- ------------------------------------------------------------------ học sinh trả lời
create or replace function public.gui_khao_sat(p_term uuid, p_club uuid, p_hai_long integer, p_chon_lai boolean, p_nhan_xet text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ms uuid;
  v_org uuid;
  v_tt text;
  v_nx text := nullif(btrim(coalesce(p_nhan_xet, '')), '');
begin
  if app.uid() is null then
    return app.loi_bs1('khong_dang_nhap');
  end if;
  if app.chi_doc_dang_bat() then
    return app.loi_bs1('che_do_chi_doc');
  end if;
  if p_club is null or p_hai_long is null or p_hai_long not between 1 and 5 or p_chon_lai is null
     or (v_nx is not null and char_length(v_nx) > 300) then
    return app.loi_bs1('du_lieu_sai');
  end if;
  v_ms := app.khao_sat_hoc_sinh(p_term);
  select t.org_id into v_org from public.term t where t.id = p_term;
  if v_ms is null or v_org is null
     or not exists (select 1 from app.cho_hien_tai(p_term) h where h.membership_id = v_ms and h.club_id = p_club) then
    return app.loi_bs1('khong_du_quyen');
  end if;
  v_tt := app.khao_sat_trang_thai(p_term);
  if v_tt in ('chua_cong_bo', 'chua_mo') then
    return app.loi_bs1('khao_sat_chua_mo');
  elsif v_tt <> 'dang_mo' then
    return app.loi_bs1('khao_sat_da_dong');
  end if;
  insert into public.khao_sat_tuan3 as k (term_id, org_id, membership_id, club_id, hai_long, chon_lai, nhan_xet)
  values (p_term, v_org, v_ms, p_club, p_hai_long, p_chon_lai, v_nx)
  on conflict (term_id, membership_id, club_id) do update
     set hai_long = excluded.hai_long, chon_lai = excluded.chon_lai, nhan_xet = excluded.nhan_xet, updated_at = now();
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('club_id', p_club, 'hai_long', p_hai_long, 'chon_lai', p_chon_lai, 'nhan_xet', v_nx));
end $$;

-- ------------------------------------------------------------------ tổng hợp (ngưỡng 5)
-- Điểm trung bình làm tròn 2 chữ số; phân bố 5 phần tử (1..5); chon_lai = [có, không].
create or replace function app.khao_sat_gop(p_term uuid, p_club uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'tra_loi', count(*),
    'diem_tb', round(avg(k.hai_long)::numeric, 2),
    'phan_bo', jsonb_build_array(count(*) filter (where k.hai_long = 1), count(*) filter (where k.hai_long = 2),
                                 count(*) filter (where k.hai_long = 3), count(*) filter (where k.hai_long = 4),
                                 count(*) filter (where k.hai_long = 5)),
    'chon_lai', jsonb_build_array(count(*) filter (where k.chon_lai), count(*) filter (where not k.chon_lai)),
    'co_nhan_xet', count(*) filter (where k.nhan_xet is not null))
    from public.khao_sat_tuan3 k
   where k.term_id = p_term and (p_club is null or k.club_id = p_club)
$$;
revoke all on function app.khao_sat_gop(uuid, uuid) from public;
grant execute on function app.khao_sat_gop(uuid, uuid) to service_role;

-- CLB được phép hiện số liệu riêng: có từ 5 câu trả lời. Che bù: nếu các CLB bị che gộp lại có 1..4 HỌC SINH thì tổng trừ các CLB hiện
-- sẽ lộ họ, nên che thêm CLB hiện nhỏ nhất. Dùng chung cho thong_ke_khao_sat và thong_ke_khao_sat_clb (nếu không, hàm sau phá che bù).
create or replace function app.khao_sat_clb_hien(p_term uuid) returns table (club_id uuid)
language sql stable security definer set search_path = ''
as $$
  with dem as (
    select k.club_id, count(*) as n from public.khao_sat_tuan3 k where k.term_id = p_term group by k.club_id
  ), che as (
    select count(distinct k.membership_id) as hs
      from public.khao_sat_tuan3 k join dem d on d.club_id = k.club_id and d.n < 5 where k.term_id = p_term
  ), nho as (
    select d.club_id from dem d where d.n >= 5 order by d.n asc, d.club_id limit 1
  )
  select d.club_id from dem d, che
   where d.n >= 5 and not (che.hs between 1 and 4 and d.club_id = (select club_id from nho))
$$;
revoke all on function app.khao_sat_clb_hien(uuid) from public;
grant execute on function app.khao_sat_clb_hien(uuid) to service_role;

create or replace function public.thong_ke_khao_sat(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_co_cho integer;
  v_hs integer;
  v_tong jsonb := null;
  v_clb jsonb;
  v_an integer;
begin
  if app.uid() is null or not exists (select 1 from public.term t where t.id = p_term) or not public.term_admin(p_term) then
    return app.loi_bs1('khong_du_quyen');
  end if;
  select count(distinct h.membership_id) into v_co_cho from app.cho_hien_tai(p_term) h where h.club_id is not null;
  select count(distinct k.membership_id) into v_hs from public.khao_sat_tuan3 k where k.term_id = p_term;
  if v_hs >= 5 then
    v_tong := app.khao_sat_gop(p_term, null);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('club_id', c.id, 'ten', c.name) || app.khao_sat_gop(p_term, c.id)
                            order by c.name, c.id), '[]'::jsonb)
    into v_clb
    from app.khao_sat_clb_hien(p_term) h join public.club c on c.id = h.club_id;
  select count(*) into v_an from (select distinct club_id from public.khao_sat_tuan3 where term_id = p_term) x;
  v_an := v_an - jsonb_array_length(v_clb);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'co_cho', v_co_cho, 'tra_loi', v_hs, 'toi_thieu', 5, 'tong', v_tong, 'clb', v_clb, 'clb_an', coalesce(v_an, 0),
    'trang_thai', app.khao_sat_trang_thai(p_term)));
end $$;

create or replace function public.thong_ke_khao_sat_clb(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_term uuid;
  v_n integer;
begin
  if app.uid() is null then
    return app.loi_bs1('khong_dang_nhap');
  end if;
  select c.term_id into v_term from public.club c where c.id = p_club;
  if v_term is null or not app.duoc_diem_danh(p_club) then
    return app.loi_bs1('khong_du_quyen');
  end if;
  select count(*) into v_n from public.khao_sat_tuan3 k where k.club_id = p_club;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'tra_loi', v_n, 'toi_thieu', 5,
    'tong', case when exists (select 1 from app.khao_sat_clb_hien(v_term) h where h.club_id = p_club)
                 then app.khao_sat_gop(v_term, p_club) end));
end $$;

-- ------------------------------------------------------------------ thông báo (chuông)
create or replace function app.tao_nhac_khao_sat(p_user uuid default null) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  if app.chi_doc_dang_bat() then
    return 0;
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, m.org_id, 'khao_sat_tuan3',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'dong', (select w.dong from app.khao_sat_cua_so(t.id) w))
    from public.term t
    join public.membership m on m.org_id = t.org_id and m.role = 'student' and m.status = 'active'
   where t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING')
     and (p_user is null or m.user_id = p_user)
     and app.khao_sat_trang_thai(t.id) = 'dang_mo'
     and exists (select 1 from app.cho_hien_tai(t.id) h
                  where h.membership_id = m.id and h.club_id is not null
                    and not exists (select 1 from public.khao_sat_tuan3 k
                                     where k.term_id = t.id and k.membership_id = m.id and k.club_id = h.club_id))
     and not exists (select 1 from public.notification n
                      where n.user_id = m.user_id and n.kind = 'khao_sat_tuan3' and n.payload ->> 'term_id' = t.id::text);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function app.tao_nhac_khao_sat(uuid) from public;
grant execute on function app.tao_nhac_khao_sat(uuid) to service_role;

create or replace function public.thong_bao_cua_toi(p_gioi_han integer default 30) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid  uuid := app.uid();
  v_lim  integer := least(greatest(coalesce(p_gioi_han, 30), 0), 100);
  v_chua integer;
  v_muc  jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  perform app.tao_nhac_han(v_uid);
  perform app.tao_nhac_khao_sat(v_uid);   -- BS1
  select count(*) into v_chua from public.notification n where n.user_id = v_uid and n.read_at is null;
  if v_lim = 0 then
    v_muc := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb) into v_muc from (
      select jsonb_build_object(
               'id', n.id, 'kind', n.kind, 'payload', n.payload, 'read_at', n.read_at, 'created_at', n.created_at,
               'term_name', coalesce(n.payload ->> 'term_name', t.name),
               'org_slug', o.slug, 'org_name', o.name) as x
        from public.notification n
        left join public.organization o on o.id = n.org_id
        left join public.term t on t.id::text = n.payload ->> 'term_id'
       where n.user_id = v_uid
       order by n.created_at desc
       limit v_lim) s;
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('chua_doc', v_chua, 'muc', v_muc));
end $$;

revoke all on function public.khao_sat_cua_toi(uuid), public.gui_khao_sat(uuid, uuid, integer, boolean, text),
  public.thong_ke_khao_sat(uuid), public.thong_ke_khao_sat_clb(uuid), public.thong_bao_cua_toi(integer)
  from public, anonymous, authenticated;
grant execute on function public.khao_sat_cua_toi(uuid), public.gui_khao_sat(uuid, uuid, integer, boolean, text),
  public.thong_ke_khao_sat(uuid), public.thong_ke_khao_sat_clb(uuid), public.thong_bao_cua_toi(integer)
  to authenticated, service_role;
