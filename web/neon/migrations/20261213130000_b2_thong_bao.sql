-- B2: chuông thông báo, biên nhận khi nộp, nhắc hạn 48 giờ và 6 giờ trước khi đóng; email chỉ trong hạn mức ngày.
--
-- Trong ứng dụng là kênh CHÍNH (bảng `notification` có từ W2). Email chỉ là kênh phụ, gửi từ máy chủ (route cron) và luôn
-- trong hạn mức `email_quota` (Brevo Free 300 thư/ngày, cùng hạn mức với mã đăng nhập của Neon Auth).
--
--  Trigger biên nhận   registration chuyển sang / lưu lại ở trạng thái 'submitted' DO CHÍNH HỌC SINH (app.uid() khác null)
--                      -> một thông báo `bien_nhan_nop` (giữ MỘT biên nhận mới nhất mỗi học sinh mỗi học kỳ). Chỉ trong ứng dụng.
--  app.tao_nhac_han(user|null)   tạo `nhac_han_48h` (hạn đóng trong (6 giờ, 48 giờ]) và `nhac_han_6h` (trong (0, 6 giờ]) cho
--                      học sinh đang hoạt động chưa nộp của học kỳ OPEN có hạn đóng. Mỗi loại tối đa 1 lần / học sinh / học kỳ.
--                      Không làm gì khi đang chế độ chỉ đọc (A6).
--  thong_bao_cua_toi(gioi_han)   người dùng đăng nhập: tự tạo nhắc hạn của mình (lười, không cần lịch chạy) rồi trả số chưa đọc
--                      + tối đa `gioi_han` thông báo mới nhất (0 = chỉ đếm), kèm tên học kỳ và trường.
--  danh_dau_da_doc(id|null)      đánh dấu đã đọc một thông báo của mình, hoặc tất cả.
--  quet_nhac_han()               service_role (cron): tạo nhắc hạn cho mọi học sinh.
--  lay_thu_can_gui(toi_da)       service_role: giữ chỗ trong hạn mức ngày rồi trả các thư cần gửi (chỉ nhắc hạn, chưa đọc trong
--                      ứng dụng, học sinh vẫn chưa nộp, email đã xác minh; nhắc 48 giờ chờ 3 giờ để ứng dụng đi trước). Đánh dấu emailed_at ngay.
--  tra_lai_thu(ids)              service_role: thư gửi hỏng -> bỏ đánh dấu và trả lại hạn mức.

-- ------------------------------------------------------------------ chỉ mục cho việc chống trùng và hàng đợi thư
create index if not exists notification_kind_term_idx on public.notification (user_id, kind, (payload ->> 'term_id'));
create index if not exists notification_cho_gui_idx on public.notification (created_at) where emailed_at is null and read_at is null;

-- ------------------------------------------------------------------ biên nhận khi nộp
create or replace function app.bien_nhan_nop() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_org  uuid;
  v_ten  text;
begin
  if app.uid() is null or new.status <> 'submitted' then
    return null;   -- chỉ khi chính học sinh nộp qua ứng dụng; nhập liệu của hệ thống không sinh biên nhận
  end if;
  if tg_op = 'UPDATE' and old.status = 'submitted' and old.version = new.version then
    return null;
  end if;
  select m.user_id, m.org_id into v_user, v_org from public.membership m where m.id = new.membership_id;
  select t.name into v_ten from public.term t where t.id = new.term_id;
  if v_user is null then
    return null;
  end if;
  delete from public.notification n
   where n.user_id = v_user and n.kind = 'bien_nhan_nop' and n.payload ->> 'term_id' = new.term_id::text;
  insert into public.notification (user_id, org_id, kind, payload)
  values (v_user, v_org, 'bien_nhan_nop',
          jsonb_build_object('term_id', new.term_id, 'term_name', v_ten, 'version', new.version,
                             'luc', coalesce(new.updated_at, now()), 'nop_luc', new.submitted_at));
  return null;
end $$;

drop trigger if exists registration_bien_nhan on public.registration;
create trigger registration_bien_nhan after insert or update on public.registration
  for each row execute function app.bien_nhan_nop();

-- ------------------------------------------------------------------ nhắc hạn (dùng chung cho đọc lười và cron)
create or replace function app.tao_nhac_han(p_user uuid default null) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_n  integer := 0;
  v_k  integer;
begin
  if app.chi_doc_dang_bat() then
    return 0;
  end if;
  with ung_vien as (
    select m.user_id, m.org_id, t.id as term_id, t.name as term_name, t.closes_at,
           case when t.closes_at <= now() + interval '6 hours' then 'nhac_han_6h' else 'nhac_han_48h' end as kind
      from public.term t
      join public.membership m on m.org_id = t.org_id and m.role = 'student' and m.status = 'active'
     where t.phase = 'OPEN'
       and t.closes_at is not null
       and t.closes_at > now()
       and t.closes_at <= now() + interval '48 hours'
       and (p_user is null or m.user_id = p_user)
       and not exists (select 1 from public.registration r
                        where r.term_id = t.id and r.membership_id = m.id and r.status = 'submitted')
  )
  insert into public.notification (user_id, org_id, kind, payload)
  select u.user_id, u.org_id, u.kind,
         jsonb_build_object('term_id', u.term_id, 'term_name', u.term_name, 'closes_at', u.closes_at)
    from ung_vien u
   where not exists (select 1 from public.notification n
                      where n.user_id = u.user_id and n.kind = u.kind and n.payload ->> 'term_id' = u.term_id::text);
  get diagnostics v_k = row_count;
  v_n := v_n + v_k;
  return v_n;
end $$;

revoke all on function app.tao_nhac_han(uuid), app.bien_nhan_nop() from public;

-- ------------------------------------------------------------------ đọc của người dùng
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

create or replace function public.danh_dau_da_doc(p_id uuid default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_n   integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  update public.notification n set read_at = now()
   where n.user_id = v_uid and n.read_at is null and (p_id is null or n.id = p_id);
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_doc', v_n));
end $$;

-- ------------------------------------------------------------------ hàng đợi email (chỉ máy chủ)
create or replace function public.quet_nhac_han() returns integer
language plpgsql security definer set search_path = ''
as $$
begin
  return app.tao_nhac_han(null);
end $$;

create or replace function public.lay_thu_can_gui(p_toi_da integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ngay date := (now() at time zone 'utc')::date;
  -- Tran cung 100 thu/ngay: Brevo Free 300/ngay dung chung voi ma dang nhap, chua 200 cho ma dang nhap.
  v_tran integer := least(greatest(coalesce(p_toi_da, 0), 0), 100);
  v_da   integer;
  v_con  integer;
  v_muc  jsonb;
  v_n    integer;
begin
  if app.chi_doc_dang_bat() then
    return '[]'::jsonb;
  end if;
  insert into public.email_quota (day, sent) values (v_ngay, 0) on conflict (day) do nothing;
  select q.sent into v_da from public.email_quota q where q.day = v_ngay for update;
  v_con := greatest(v_tran - v_da, 0);
  if v_con = 0 then
    return '[]'::jsonb;
  end if;
  with chon as (
    select n.id
      from public.notification n
     where n.emailed_at is null
       and n.read_at is null
       and n.kind in ('nhac_han_6h', 'nhac_han_48h')
       and n.created_at > now() - interval '2 days'
       and (n.kind = 'nhac_han_6h' or n.created_at <= now() - interval '3 hours')
       and exists (select 1 from neon_auth."user" u where u.id = n.user_id and u.email is not null and u."emailVerified")
       and exists (select 1 from public.term t
                    where t.id::text = n.payload ->> 'term_id' and t.phase = 'OPEN' and t.closes_at > now())
       and not exists (select 1 from public.registration r join public.membership m on m.id = r.membership_id
                        where m.user_id = n.user_id and r.term_id::text = n.payload ->> 'term_id' and r.status = 'submitted')
     order by case n.kind when 'nhac_han_6h' then 0 else 1 end, n.created_at
     limit v_con
     for update of n skip locked
  ), danh_dau as (
    update public.notification n set emailed_at = now() from chon where n.id = chon.id
    returning n.id, n.user_id, n.org_id, n.kind, n.payload
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', d.id, 'kind', d.kind, 'email', u.email, 'ten', coalesce(nullif(btrim(p.full_name), ''), u.name),
           'term_name', coalesce(d.payload ->> 'term_name', t.name), 'closes_at', coalesce(d.payload ->> 'closes_at', t.closes_at::text),
           'org_slug', o.slug, 'org_name', o.name)), '[]'::jsonb), count(*)
    into v_muc, v_n
    from danh_dau d
    join neon_auth."user" u on u.id = d.user_id
    left join public.profile p on p.user_id = d.user_id
    left join public.organization o on o.id = d.org_id
    left join public.term t on t.id::text = d.payload ->> 'term_id';
  update public.email_quota set sent = sent + v_n where day = v_ngay;
  return v_muc;
end $$;

create or replace function public.tra_lai_thu(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_ngay date := (now() at time zone 'utc')::date;
  v_n    integer;
begin
  update public.notification n set emailed_at = null
   where n.id = any (coalesce(p_ids, '{}'::uuid[])) and n.emailed_at is not null;
  get diagnostics v_n = row_count;
  update public.email_quota set sent = greatest(sent - v_n, 0) where day = v_ngay;
  return v_n;
end $$;

revoke all on function public.thong_bao_cua_toi(integer), public.danh_dau_da_doc(uuid),
  public.quet_nhac_han(), public.lay_thu_can_gui(integer), public.tra_lai_thu(uuid[])
  from public, anonymous, authenticated;
grant execute on function public.thong_bao_cua_toi(integer), public.danh_dau_da_doc(uuid) to authenticated, service_role;
grant execute on function public.quet_nhac_han(), public.lay_thu_can_gui(integer), public.tra_lai_thu(uuid[]) to service_role;
