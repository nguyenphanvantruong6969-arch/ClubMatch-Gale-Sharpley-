-- LT2: xoá dữ liệu MỘT học sinh theo yêu cầu (admin trường hoặc phụ huynh đã xác minh). CHÍNH SÁCH CHỜ TRUONG DUYỆT.
-- Cách làm (học theo nguyên tắc công bố: "biến mất ngay khỏi giao diện, xoá khỏi hệ thống trong 30 ngày"):
--   1. Yêu cầu -> ẩn NGAY: cờ membership.an_luc + status 'left' (mọi hàm kiểm quyền và mọi danh sách chỉ lấy thành viên
--      đang hoạt động, nên em không đăng nhập vào trường, không được xếp, không nhận nhắc); mã HS, lớp, tên (nếu em không còn ở trường nào khác) được cất vào
--      yeu_cau_xoa.sao_luu (chỉ máy chủ đọc) rồi xoá khỏi chỗ cũ; dòng danh sách (roster_entry) của em bị gỡ.
--      Policy RESTRICTIVE: dòng membership đã ẩn không ai đọc được qua API (trừ platform admin).
--   2. Trong 30 ngày: người yêu cầu, admin trường hoặc PA huỷ được -> khôi phục y như cũ từ sao_luu.
--   3. Đến hạn: public.don_du_lieu_het_han(false) (LT1, thêm loại `yeu_cau_xoa`) xoá hẳn: tệp Blob vào hàng đợi
--      tep_cho_xoa (cron xoá trên Vercel Blob), kết quả xếp chép sang ket_qua_an_danh với định danh = sha256(muối ‖ id)
--      (giữ làm bằng chứng công bằng), rồi xoá membership (kéo theo mọi dữ liệu học tập ở trường đó), liên kết phụ huynh,
--      mã phụ huynh, thông báo, đồng ý; hồ sơ (profile) nếu em không còn ở trường nào.
--   4. audit_log ghi mỗi bước, KHÔNG chứa tên / mã HS / lớp (audit_row_change bỏ các cột đó khi app.lt2_xoa = 'on').
-- Không đụng: tài khoản đăng nhập Neon Auth (neon_auth.user) và các dòng audit_log CŨ (chỉ-thêm) -> "Needs Truong".

-- ------------------------------------------------------------------ bảng
alter table public.membership add column if not exists an_luc timestamptz;

create table if not exists public.yeu_cau_xoa (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organization (id) on delete cascade,
  membership_id   uuid,                       -- không FK; đặt null khi đã xoá hẳn (không còn trỏ về ai)
  student_user_id uuid,                       -- như trên
  yeu_cau_boi     uuid not null,
  vai             text not null check (vai in ('school_admin', 'parent', 'platform_admin')),
  ly_do           text check (ly_do is null or char_length(ly_do) between 1 and 300),
  tao_luc         timestamptz not null default now(),
  xoa_luc         timestamptz not null,
  trang_thai      text not null default 'cho' check (trang_thai in ('cho', 'da_huy', 'da_xoa')),
  huy_boi         uuid,
  huy_luc         timestamptz,
  da_xoa_luc      timestamptz,
  sao_luu         jsonb check (sao_luu is null or jsonb_typeof(sao_luu) = 'object'),
  check (trang_thai = 'da_xoa' or (membership_id is not null and student_user_id is not null))
);
create unique index if not exists yeu_cau_xoa_mot_cho on public.yeu_cau_xoa (membership_id) where trang_thai = 'cho';
create index if not exists yeu_cau_xoa_den_han on public.yeu_cau_xoa (xoa_luc) where trang_thai = 'cho';

-- Kết quả xếp đã khử định danh (bằng chứng công bằng sau khi xoá học sinh).
create table if not exists public.ket_qua_an_danh (
  run_id     uuid not null references public.allocation_run (id) on delete cascade,
  term_id    uuid not null,
  org_id     uuid not null,
  dinh_danh  text not null check (dinh_danh ~ '^[0-9a-f]{64}$'),
  day_id     uuid not null,
  club_id    uuid,
  rank       integer,
  tier       text,
  round_num  integer,
  lottery_no integer,
  tao_luc    timestamptz not null default now(),
  primary key (run_id, dinh_danh, day_id)
);

-- Muối riêng mỗi trường, chỉ máy chủ đọc. 32 byte từ gen_random_uuid() (bộ sinh số ngẫu nhiên mạnh của Postgres).
create table if not exists public.muoi_an_danh (
  org_id uuid primary key references public.organization (id) on delete cascade,
  muoi   bytea not null default (uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()))
);

-- Hàng đợi tệp Vercel Blob cần xoá (cron đọc, xoá trên Blob, rồi gỡ khỏi hàng đợi).
create table if not exists public.tep_cho_xoa (
  path    text primary key,
  org_id  uuid not null,
  tao_luc timestamptz not null default now()
);

alter table public.yeu_cau_xoa enable row level security;
alter table public.ket_qua_an_danh enable row level security;
alter table public.muoi_an_danh enable row level security;
alter table public.tep_cho_xoa enable row level security;

drop policy if exists yeu_cau_xoa_select on public.yeu_cau_xoa;
create policy yeu_cau_xoa_select on public.yeu_cau_xoa for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or yeu_cau_boi = (select app.uid()) or public.is_platform_admin());
drop policy if exists ket_qua_an_danh_select on public.ket_qua_an_danh;
create policy ket_qua_an_danh_select on public.ket_qua_an_danh for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());

revoke all on public.yeu_cau_xoa, public.ket_qua_an_danh, public.muoi_an_danh, public.tep_cho_xoa
  from public, anonymous, authenticated;
-- sao_luu (tên, mã HS, lớp đã cất) không bao giờ ra API.
grant select (id, org_id, membership_id, student_user_id, yeu_cau_boi, vai, ly_do, tao_luc, xoa_luc, trang_thai,
              huy_boi, huy_luc, da_xoa_luc) on public.yeu_cau_xoa to authenticated;
grant select on public.ket_qua_an_danh to authenticated;
grant all on public.yeu_cau_xoa, public.ket_qua_an_danh, public.muoi_an_danh, public.tep_cho_xoa to service_role;
select app.gan_chan_chi_doc('public.yeu_cau_xoa');
select app.gan_chan_chi_doc('public.ket_qua_an_danh');
select app.gan_chan_chi_doc('public.muoi_an_danh');
select app.gan_chan_chi_doc('public.tep_cho_xoa');

-- Dòng membership đã ẩn: không ai đọc được qua API (chính em, admin, phụ huynh), trừ platform admin.
drop policy if exists membership_an on public.membership;
create policy membership_an on public.membership as restrictive for select to authenticated
  using (an_luc is null or public.is_platform_admin());

-- Chỉ hàm của hệ thống được đặt / gỡ cờ ẩn.
create or replace function app.lt2_khoa_an_luc() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anonymous', 'authenticated') and new.an_luc is distinct from old.an_luc then
    raise exception 'membership.an_luc is managed by the system' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.lt2_khoa_an_luc() from public, anonymous, authenticated;
drop trigger if exists membership_lt2_an_luc on public.membership;
create trigger membership_lt2_an_luc before update on public.membership
  for each row execute function app.lt2_khoa_an_luc();

-- ------------------------------------------------------------------ nhật ký không chứa dữ liệu cá nhân
-- Như bản W2, thêm: khi app.lt2_xoa = 'on' (chỉ các hàm LT2 đặt, trong giao dịch) thì bỏ các cột định danh.
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  r     jsonb := coalesce(r_new, r_old);
  v_org uuid;
begin
  if tg_table_name = 'organization' then
    v_org := (r ->> 'id')::uuid;
  else
    v_org := (r ->> 'org_id')::uuid;
  end if;
  if tg_table_name = 'invite' then     -- ma moi la bi mat: khong ghi vao nhat ky
    r_old := r_old - 'code';
    r_new := r_new - 'code';
  end if;
  if coalesce(current_setting('app.lt2_xoa', true), '') = 'on' then
    r_old := r_old - array['student_code', 'class_name'];
    r_new := r_new - array['student_code', 'class_name'];
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), lower(tg_op), tg_table_name, (r ->> 'id')::uuid, r_old, r_new);
  return null;
end $$;

-- ------------------------------------------------------------------ yêu cầu / huỷ / danh sách
create or replace function app.lt2_loi(p_code text) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false, 'data', null,
                            'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', '{}'::jsonb)))
$$;
revoke all on function app.lt2_loi(text) from public, anonymous;
grant execute on function app.lt2_loi(text) to authenticated, service_role;

create or replace function public.yeu_cau_xoa_hoc_sinh(p_membership uuid, p_ly_do text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  m public.membership;
  v_vai text;
  v_ly_do text := nullif(btrim(coalesce(p_ly_do, '')), '');
  v_ten text;
  v_khac boolean;
  v_roster jsonb;
  v_id uuid;
  v_han timestamptz := now() + interval '30 days';
begin
  if v_uid is null then return app.lt2_loi('khong_du_quyen'); end if;
  if v_ly_do is not null and (char_length(v_ly_do) > 300 or v_ly_do ~ '[[:cntrl:]]') then
    return app.lt2_loi('du_lieu_sai');
  end if;
  select * into m from public.membership where id = p_membership for update;
  if not found then return app.lt2_loi('khong_tim_thay'); end if;
  -- Quyền trước, rồi mới nói tình trạng (người không có quyền không dò được gì).
  if public.has_role(m.org_id, array['school_admin']) then
    v_vai := 'school_admin';
  elsif exists (select 1 from public.guardian_link g where g.parent_user_id = v_uid and g.student_user_id = m.user_id
                  and g.org_id = m.org_id and g.verified_at is not null) then
    v_vai := 'parent';
  elsif public.is_platform_admin() then
    v_vai := 'platform_admin';
  else
    return app.lt2_loi('khong_du_quyen');
  end if;
  if m.role <> 'student' then return app.lt2_loi('khong_tim_thay'); end if;
  if m.an_luc is not null or exists (select 1 from public.yeu_cau_xoa where membership_id = m.id and trang_thai = 'cho') then
    return app.lt2_loi('da_co_yeu_cau');
  end if;

  perform set_config('app.lt2_xoa', 'on', true);
  -- Em còn ở trường khác (chưa ẩn) thì giữ tên ở hồ sơ, vì trường kia vẫn cần.
  v_khac := exists (select 1 from public.membership x where x.user_id = m.user_id and x.id <> m.id and x.an_luc is null);
  select full_name into v_ten from public.profile where user_id = m.user_id;
  select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into v_roster
    from public.roster_entry r where r.org_id = m.org_id and r.claimed_by = m.user_id;

  insert into public.yeu_cau_xoa (org_id, membership_id, student_user_id, yeu_cau_boi, vai, ly_do, xoa_luc, sao_luu)
  values (m.org_id, m.id, m.user_id, v_uid, v_vai, v_ly_do, v_han,
          jsonb_build_object('student_code', m.student_code, 'class_name', m.class_name, 'status', m.status,
                             'left_at', m.left_at, 'full_name', v_ten, 'roster', v_roster))
  returning id into v_id;

  update public.membership set an_luc = now(), student_code = null, class_name = null, status = 'left' where id = m.id;
  delete from public.roster_entry where org_id = m.org_id and claimed_by = m.user_id;
  if not v_khac then
    update public.profile set full_name = '' where user_id = m.user_id;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (m.org_id, v_uid, 'yeu_cau_xoa_du_lieu', 'membership', m.id,
          jsonb_build_object('yeu_cau', v_id, 'vai', v_vai, 'xoa_luc', v_han));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id, 'xoa_luc', v_han), 'errors', '[]'::jsonb);
end $$;

create or replace function public.huy_yeu_cau_xoa(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  y public.yeu_cau_xoa;
  s jsonb;
  v_ma text;
  v_ma_trung boolean := false;
  v_ds_mat integer := 0;
  r jsonb;
begin
  if v_uid is null then return app.lt2_loi('khong_du_quyen'); end if;
  select * into y from public.yeu_cau_xoa where id = p_id for update;
  if not found then return app.lt2_loi('khong_tim_thay'); end if;
  -- Người yêu cầu là phụ huynh thì phải VẪN là phụ huynh đã xác minh của em lúc huỷ.
  if not (public.has_role(y.org_id, array['school_admin']) or public.is_platform_admin()
          or (y.yeu_cau_boi = v_uid and (y.vai <> 'parent' or exists (
                select 1 from public.guardian_link g where g.parent_user_id = v_uid and g.student_user_id = y.student_user_id
                   and g.org_id = y.org_id and g.verified_at is not null)))) then
    return app.lt2_loi('khong_du_quyen');
  end if;
  if y.trang_thai <> 'cho' or now() >= y.xoa_luc then return app.lt2_loi('khong_huy_duoc'); end if;

  perform set_config('app.lt2_xoa', 'on', true);
  s := y.sao_luu;
  v_ma := s ->> 'student_code';
  -- Mã HS đã được cấp cho em khác trong lúc chờ: khôi phục không có mã (admin đặt lại), báo cho người huỷ.
  if v_ma is not null and exists (select 1 from public.membership x where x.org_id = y.org_id and x.student_code = v_ma) then
    v_ma_trung := true;
    v_ma := null;
  end if;
  update public.membership set an_luc = null, student_code = v_ma, class_name = s ->> 'class_name',
         status = coalesce(s ->> 'status', 'active'), left_at = (s ->> 'left_at')::timestamptz
   where id = y.membership_id;
  -- Tên luôn được cất; chỉ điền lại khi hồ sơ đang để trống (trường khác có thể đã đổi tên trong lúc chờ).
  if s ->> 'full_name' is not null then
    update public.profile set full_name = s ->> 'full_name' where user_id = y.student_user_id and full_name = '';
  end if;
  for r in select * from jsonb_array_elements(coalesce(s -> 'roster', '[]'::jsonb)) loop
    insert into public.roster_entry
      select * from jsonb_populate_record(null::public.roster_entry, r)
    on conflict do nothing;
    if not found then v_ds_mat := v_ds_mat + 1; end if;
  end loop;
  update public.yeu_cau_xoa set trang_thai = 'da_huy', huy_boi = v_uid, huy_luc = now(), sao_luu = null where id = y.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (y.org_id, v_uid, 'huy_yeu_cau_xoa_du_lieu', 'membership', y.membership_id, jsonb_build_object('yeu_cau', y.id));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', y.id, 'ma_hs_da_dung', v_ma_trung, 'dong_ds_khong_khoi_phuc', v_ds_mat),
                            'errors', '[]'::jsonb);
end $$;

-- Danh sách cho admin trường (và PA): kèm tên / mã đã cất để admin biết là em nào, chỉ cho yêu cầu đang chờ.
create or replace function public.ds_yeu_cau_xoa(p_org uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
    return app.lt2_loi('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', y.id, 'vai', y.vai, 'ly_do', y.ly_do, 'tao_luc', y.tao_luc, 'xoa_luc', y.xoa_luc,
             'trang_thai', y.trang_thai,
             'ten', case when y.trang_thai = 'cho' then coalesce(y.sao_luu ->> 'full_name', nullif(p.full_name, '')) end,
             'ma_hs', case when y.trang_thai = 'cho' then y.sao_luu ->> 'student_code' end,
             'lop', case when y.trang_thai = 'cho' then y.sao_luu ->> 'class_name' end)
           order by y.tao_luc desc)
      from public.yeu_cau_xoa y left join public.profile p on p.user_id = y.student_user_id
     where y.org_id = p_org), '[]'::jsonb));
end $$;

-- Phụ huynh: các em mình đã liên kết (đã xác minh) và yêu cầu đang chờ của từng em.
create or replace function public.con_co_the_xoa()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', m.id, 'org_name', o.name, 'ten', p.full_name,
           'yeu_cau', (select jsonb_build_object('id', y.id, 'xoa_luc', y.xoa_luc) from public.yeu_cau_xoa y
                        where y.membership_id = m.id and y.trang_thai = 'cho' and y.yeu_cau_boi = app.uid())
         ) order by o.name), '[]'::jsonb))
  from public.guardian_link g
  join public.membership m on m.user_id = g.student_user_id and m.org_id = g.org_id and m.role = 'student'
  join public.organization o on o.id = g.org_id
  left join public.profile p on p.user_id = g.student_user_id
  where g.parent_user_id = app.uid() and g.verified_at is not null
$$;

revoke all on function public.yeu_cau_xoa_hoc_sinh(uuid, text), public.huy_yeu_cau_xoa(uuid), public.ds_yeu_cau_xoa(uuid),
  public.con_co_the_xoa() from public, anonymous;
grant execute on function public.yeu_cau_xoa_hoc_sinh(uuid, text), public.huy_yeu_cau_xoa(uuid), public.ds_yeu_cau_xoa(uuid),
  public.con_co_the_xoa() to authenticated, service_role;

-- ------------------------------------------------------------------ xoá hẳn khi đến hạn (gọi từ don_du_lieu_het_han)
create or replace function app.xoa_hoc_sinh_den_han(p_chi_dem boolean)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  y public.yeu_cau_xoa;
  n integer := 0;
  v_muoi bytea;
  v_con_truong_khac boolean;
begin
  if p_chi_dem then
    select count(*) into n from public.yeu_cau_xoa where trang_thai = 'cho' and xoa_luc <= now();
    return n;
  end if;
  perform set_config('app.lt2_xoa', 'on', true);
  for y in select * from public.yeu_cau_xoa where trang_thai = 'cho' and xoa_luc <= now() order by xoa_luc for update skip locked loop
    -- 1. Tệp Blob của bài làm: vào hàng đợi trước khi dòng bài làm bị xoá theo membership. Xếp cả THƯ MỤC của mỗi
    --    lượt làm (`<attempt>/`): tệp đã tải lên mà chưa xác nhận (không có dòng media_object) cũng bị xoá.
    insert into public.tep_cho_xoa (path, org_id)
      select a.id::text || '/', y.org_id from public.attempt a where a.membership_id = y.membership_id
    on conflict (path) do nothing;
    -- 2. Kết quả xếp giữ lại, định danh thay bằng sha256(muối của trường ‖ id thành viên).
    insert into public.muoi_an_danh (org_id) values (y.org_id) on conflict (org_id) do nothing;
    select muoi into v_muoi from public.muoi_an_danh where org_id = y.org_id;
    insert into public.ket_qua_an_danh (run_id, term_id, org_id, dinh_danh, day_id, club_id, rank, tier, round_num, lottery_no)
      select r.run_id, r.term_id, y.org_id, encode(sha256(v_muoi || convert_to(r.membership_id::text, 'UTF8')), 'hex'),
             r.day_id, r.club_id, r.rank, r.tier, r.round_num, r.lottery_no
        from public.allocation_result r where r.membership_id = y.membership_id
    on conflict do nothing;
    -- 3. Dữ liệu gắn với em ở trường này.
    delete from public.guardian_link where student_user_id = y.student_user_id and org_id = y.org_id;
    delete from public.parent_link_code where student_user_id = y.student_user_id and org_id = y.org_id;
    delete from public.notification where user_id = y.student_user_id and org_id = y.org_id;
    delete from public.consent where org_id = y.org_id and (user_id = y.student_user_id or subject_user_id = y.student_user_id);
    delete from public.roster_entry where org_id = y.org_id and claimed_by = y.student_user_id;
    delete from public.membership where id = y.membership_id;   -- kéo theo phiếu, nguyện vọng, bài làm, điểm, điểm danh...
    v_con_truong_khac := exists (select 1 from public.membership where user_id = y.student_user_id);
    if not v_con_truong_khac then
      delete from public.profile where user_id = y.student_user_id;
    end if;
    -- Không còn trỏ về em: bỏ id thành viên, id người dùng, lý do (chữ tự do).
    update public.yeu_cau_xoa set trang_thai = 'da_xoa', da_xoa_luc = now(), sao_luu = null,
           membership_id = null, student_user_id = null, ly_do = null
     where id = y.id;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (y.org_id, null, 'xoa_du_lieu_hoc_sinh', 'membership', y.membership_id,
            jsonb_build_object('yeu_cau', y.id, 'xoa_ho_so', not v_con_truong_khac));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function app.xoa_hoc_sinh_den_han(boolean) from public, anonymous, authenticated;
grant execute on function app.xoa_hoc_sinh_den_han(boolean) to service_role;

-- Như LT1, thêm loại `yeu_cau_xoa` (yêu cầu xoá học sinh đã quá 30 ngày).
create or replace function public.don_du_lieu_het_han(p_chi_dem boolean default true)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_bay_gio timestamptz := clock_timestamp();
  n_thu integer; n_moi integer; n_ph integer; n_tb integer; n_quota integer; n_don integer; n_xoa integer;
  v_so jsonb;
begin
  if not p_chi_dem and app.chi_doc_dang_bat() then
    return jsonb_build_object('ok', false, 'data', null,
                              'errors', jsonb_build_array(jsonb_build_object('code', 'chi_doc_dang_bat', 'params', '{}'::jsonb)));
  end if;

  if p_chi_dem then
    select count(*) into n_thu from public.lan_thu_that_bai where window_start < v_bay_gio - interval '1 day';
    select count(*) into n_moi from public.invite
      where expires_at < v_bay_gio - interval '30 days' or (used >= max_uses and created_at < v_bay_gio - interval '30 days');
    select count(*) into n_ph from public.parent_link_code where het_han < v_bay_gio - interval '30 days';
    select count(*) into n_tb from public.notification
      where (read_at is not null and created_at < v_bay_gio - interval '180 days') or created_at < v_bay_gio - interval '365 days';
    select count(*) into n_quota from public.email_quota where day < (v_bay_gio - interval '90 days')::date;
    select count(*) into n_don from public.school_application
      where trang_thai in ('tu_choi', 'huy') and coalesce(reviewed_at, created_at) < v_bay_gio - interval '180 days';
  else
    delete from public.lan_thu_that_bai where window_start < v_bay_gio - interval '1 day';
    get diagnostics n_thu = row_count;
    delete from public.invite
      where expires_at < v_bay_gio - interval '30 days' or (used >= max_uses and created_at < v_bay_gio - interval '30 days');
    get diagnostics n_moi = row_count;
    delete from public.parent_link_code where het_han < v_bay_gio - interval '30 days';
    get diagnostics n_ph = row_count;
    delete from public.notification
      where (read_at is not null and created_at < v_bay_gio - interval '180 days') or created_at < v_bay_gio - interval '365 days';
    get diagnostics n_tb = row_count;
    delete from public.email_quota where day < (v_bay_gio - interval '90 days')::date;
    get diagnostics n_quota = row_count;
    delete from public.school_application
      where trang_thai in ('tu_choi', 'huy') and coalesce(reviewed_at, created_at) < v_bay_gio - interval '180 days';
    get diagnostics n_don = row_count;
  end if;
  n_xoa := app.xoa_hoc_sinh_den_han(p_chi_dem);

  v_so := jsonb_build_object('lan_thu_that_bai', n_thu, 'invite', n_moi, 'parent_link_code', n_ph,
                             'notification', n_tb, 'email_quota', n_quota, 'school_application', n_don,
                             'yeu_cau_xoa', n_xoa);
  if not p_chi_dem then
    insert into public.lan_don_du_lieu (so_dong) values (v_so);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('chi_dem', p_chi_dem, 'so_dong', v_so), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ hàng đợi tệp cho cron
create or replace function public.lay_tep_cho_xoa(p_toi_da integer default 100)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(path order by tao_luc), '[]'::jsonb)
    from (select path, tao_luc from public.tep_cho_xoa order by tao_luc limit greatest(1, least(coalesce(p_toi_da, 100), 1000))) t
$$;
create or replace function public.da_xoa_tep(p_paths text[])
returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  delete from public.tep_cho_xoa where path = any (p_paths);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.lay_tep_cho_xoa(integer), public.da_xoa_tep(text[]) from public, anonymous, authenticated;
grant execute on function public.lay_tep_cho_xoa(integer), public.da_xoa_tep(text[]) to service_role;
