-- NF2: thông báo một chiều của câu lạc bộ (giống mục "notice" của BAND, bài đăng của ParentSquare): giáo viên CLB hoặc admin
-- trường đăng một thông báo ngắn; mọi em đang giữ chỗ ở CLB nhận thông báo trong ứng dụng; người đăng thấy bao nhiêu em đã xem.
-- Không có trả lời, bình luận, tệp hay đường dẫn (không phải phòng chat cần kiểm duyệt).
--
--   club_notice        một thông báo: tiêu đề 1..120, nội dung 1..2000 ký tự; xoá thì xoá hẳn (người đăng hoặc admin).
--   club_notice_recipient  em nào được gửi thông báo nào (lúc đăng) và đã xem lúc nào; em vào CLB sau không thấy thông báo cũ,
--                          em rời CLB vẫn giữ thông báo đã nhận, nên "x/y đã xem" luôn đúng.
--   public.dang_thong_bao_clb(club, tieu_de, noi_dung)  giáo viên CLB / admin; chỉ PUBLISHED, APPEAL, MONITORING; không khi chỉ
--                       đọc; tối đa 10 thông báo mỗi CLB trong 24 giờ; báo mọi em đang giữ chỗ (notification 'thong_bao_clb').
--   public.xoa_thong_bao_clb(id)                         người đăng hoặc admin.
--   public.thong_bao_clb_quan_ly(club)                   giáo viên CLB / admin: các thông báo, số em nhận, số em đã xem.
--   public.thong_bao_clb_cua_toi(term)                   học sinh: thông báo em được gửi trong học kỳ.
--   public.da_xem_thong_bao_clb(ids)                     học sinh đánh dấu đã xem (chỉ thông báo em được nhận).

create table if not exists public.club_notice (
  id         uuid primary key default gen_random_uuid(),
  club_id    uuid not null references public.club (id) on delete cascade,
  term_id    uuid not null references public.term (id) on delete cascade,
  org_id     uuid not null references public.organization (id) on delete cascade,
  author_id  uuid,
  tieu_de    text not null check (char_length(btrim(tieu_de)) between 1 and 120),
  noi_dung   text not null check (char_length(btrim(noi_dung)) between 1 and 2000),
  so_nhan    integer not null default 0,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists club_notice_club_idx on public.club_notice (club_id, created_at desc);
create index if not exists club_notice_term_idx on public.club_notice (term_id, created_at desc);

create table if not exists public.club_notice_recipient (
  notice_id  uuid not null references public.club_notice (id) on delete cascade,
  user_id    uuid not null,
  seen_at    timestamptz,
  primary key (notice_id, user_id)
);
create index if not exists club_notice_recipient_user_idx on public.club_notice_recipient (user_id);
create index if not exists notification_thong_bao_clb_idx on public.notification ((payload ->> 'notice_id')) where kind = 'thong_bao_clb';

alter table public.club_notice enable row level security;
alter table public.club_notice_recipient enable row level security;
-- Đọc qua hàm (security definer); bảng chỉ mở cho người quản lý CLB và cho chính em đã xem.
drop policy if exists club_notice_select on public.club_notice;
create policy club_notice_select on public.club_notice for select to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(club_id));
drop policy if exists club_notice_recipient_select on public.club_notice_recipient;
create policy club_notice_recipient_select on public.club_notice_recipient for select to authenticated using (user_id = app.uid());
revoke all on public.club_notice, public.club_notice_recipient from anonymous, authenticated;
grant select on public.club_notice, public.club_notice_recipient to authenticated;
grant all on public.club_notice, public.club_notice_recipient to service_role;
select app.gan_chan_chi_doc('public.club_notice');
select app.gan_chan_chi_doc('public.club_notice_recipient');

create or replace function app.loi_nf2(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_nf2(text, jsonb) from public;
grant execute on function app.loi_nf2(text, jsonb) to authenticated, service_role;

-- ------------------------------------------------------------------ đăng
create or replace function public.dang_thong_bao_clb(p_club uuid, p_tieu_de text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_td text := btrim(coalesce(p_tieu_de, ''));
  v_nd text := btrim(coalesce(p_noi_dung, ''));
  v_id uuid;
  v_n integer;
begin
  if v_uid is null then return app.loi_nf2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf2('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not (public.term_admin(c.term_id) or public.is_club_staff(c.id)) then return app.loi_nf2('khong_du_quyen'); end if;
  perform 1 from public.club where id = p_club for no key update;     -- tuần tự hoá giới hạn 10 / 24 giờ của mỗi CLB
  if char_length(v_td) not between 1 and 120 or char_length(v_nd) not between 1 and 2000 then
    return app.loi_nf2('thong_bao_sai_do_dai', jsonb_build_object('td', 120, 'nd', 2000));
  end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_nf2('sai_giai_doan_cho'); end if;
  if (select count(*) from public.audit_log a where a.action = 'dang_thong_bao_clb' and a.entity_id = p_club
        and a.at > clock_timestamp() - interval '24 hours') >= 10 then
    return app.loi_nf2('qua_nhieu_thong_bao', jsonb_build_object('toi_da', 10));
  end if;
  insert into public.club_notice (club_id, term_id, org_id, author_id, tieu_de, noi_dung)
  values (p_club, t.id, t.org_id, v_uid, v_td, v_nd) returning id into v_id;
  insert into public.club_notice_recipient (notice_id, user_id)
  select distinct v_id, m.user_id
    from app.cho_hien_tai(t.id) h
    join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active' and m.user_id is not null
   where h.club_id = p_club;
  get diagnostics v_n = row_count;
  insert into public.notification (user_id, org_id, kind, payload)
  select r.user_id, t.org_id, 'thong_bao_clb',
         jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'notice_id', v_id, 'tieu_de', v_td)
    from public.club_notice_recipient r where r.notice_id = v_id;
  update public.club_notice set so_nhan = v_n where id = v_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'dang_thong_bao_clb', 'club', p_club, jsonb_build_object('notice_id', v_id, 'tieu_de', v_td, 'so_nhan', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id, 'so_nhan', v_n));
end $$;
revoke all on function public.dang_thong_bao_clb(uuid, text, text) from public, anonymous, authenticated;
grant execute on function public.dang_thong_bao_clb(uuid, text, text) to authenticated, service_role;

create or replace function public.xoa_thong_bao_clb(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  n public.club_notice;
begin
  if v_uid is null then return app.loi_nf2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf2('che_do_chi_doc'); end if;
  select * into n from public.club_notice where id = p_id;
  if n.id is null or not (public.term_admin(n.term_id) or (n.author_id = v_uid and public.is_club_staff(n.club_id))) then
    return app.loi_nf2('khong_du_quyen');
  end if;
  delete from public.notification where kind = 'thong_bao_clb' and org_id = n.org_id and payload ->> 'notice_id' = n.id::text;
  delete from public.club_notice where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (n.org_id, v_uid, 'xoa_thong_bao_clb', 'club', n.club_id, jsonb_build_object('notice_id', n.id, 'tieu_de', n.tieu_de));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;
revoke all on function public.xoa_thong_bao_clb(uuid) from public, anonymous, authenticated;
grant execute on function public.xoa_thong_bao_clb(uuid) to authenticated, service_role;

-- ------------------------------------------------------------------ đọc
create or replace function public.thong_bao_clb_quan_ly(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not (public.term_admin(c.term_id) or public.is_club_staff(c.id)) then
    return app.loi_nf2('khong_du_quyen');
  end if;
  select * into t from public.term where id = c.term_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'org_id', t.org_id,
    'clb', jsonb_build_object('id', c.id, 'name', c.name,
                              'so_em', (select count(*) from app.cho_hien_tai(t.id) h where h.club_id = c.id)),
    'thong_bao', coalesce((
      select jsonb_agg(jsonb_build_object('id', n.id, 'tieu_de', n.tieu_de, 'noi_dung', n.noi_dung, 'created_at', n.created_at,
                                          'so_nhan', n.so_nhan, 'cua_toi', n.author_id = app.uid(),
                                          'xoa_duoc', public.term_admin(n.term_id) or (n.author_id = app.uid() and public.is_club_staff(n.club_id)),
                                          'da_xem', (select count(*) from public.club_notice_recipient r where r.notice_id = n.id and r.seen_at is not null))
                       order by n.created_at desc)
        from public.club_notice n where n.club_id = p_club), '[]'::jsonb)));
end $$;
revoke all on function public.thong_bao_clb_quan_ly(uuid) from public, anonymous, authenticated;
grant execute on function public.thong_bao_clb_quan_ly(uuid) to authenticated, service_role;

-- Học sinh: thông báo em được gửi trong học kỳ (50 thông báo mới nhất).
create or replace function public.thong_bao_clb_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_nf2('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(x.j order by x.created_at desc) from (
      select n.created_at,
             jsonb_build_object('id', n.id, 'club_id', n.club_id, 'club_name', c.name, 'tieu_de', n.tieu_de, 'noi_dung', n.noi_dung,
                                'created_at', n.created_at, 'da_xem', r.seen_at is not null) as j
        from public.club_notice_recipient r
        join public.club_notice n on n.id = r.notice_id
        join public.club c on c.id = n.club_id
       where r.user_id = v_uid and n.term_id = p_term
       order by n.created_at desc limit 50) x), '[]'::jsonb));
end $$;
revoke all on function public.thong_bao_clb_cua_toi(uuid) from public, anonymous, authenticated;
grant execute on function public.thong_bao_clb_cua_toi(uuid) to authenticated, service_role;

create or replace function public.da_xem_thong_bao_clb(p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_n integer;
begin
  if v_uid is null then return app.loi_nf2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf2('che_do_chi_doc'); end if;
  if cardinality(coalesce(p_ids, '{}'::uuid[])) > 100 then return app.loi_nf2('du_lieu_sai'); end if;
  update public.club_notice_recipient set seen_at = clock_timestamp()
   where user_id = v_uid and seen_at is null and notice_id = any (coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_n = row_count;
  update public.notification set read_at = coalesce(read_at, now())
   where user_id = v_uid and kind = 'thong_bao_clb' and read_at is null
     and payload ->> 'notice_id' = any (select x::text from unnest(coalesce(p_ids, '{}'::uuid[])) x);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_xem', v_n));
end $$;
revoke all on function public.da_xem_thong_bao_clb(uuid[]) from public, anonymous, authenticated;
grant execute on function public.da_xem_thong_bao_clb(uuid[]) to authenticated, service_role;
