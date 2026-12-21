-- NF3: thông báo đẩy (Web Push) cho các thông báo trong ứng dụng. Học sinh bật trên máy của mình (Android, máy tính; iPhone từ
-- iOS 16.4 khi đã thêm ứng dụng vào Màn hình chính). Mỗi giờ route cron gửi các thông báo mới chưa đẩy tới mọi máy đã bật.
-- Không thay thư điện tử: thư vẫn giữ hạn mức ngày cho mã đăng nhập (B2).
--
--   push_subscription   một máy đã bật: endpoint (https, do trình duyệt cấp), khoá p256dh / auth; mỗi người tối đa 10 máy.
--                       Chỉ chủ đọc dòng của mình; không ai ghi thẳng.
--   notification.pushed_at   lúc đã đẩy (null = chưa); chỉ thông báo trong 24 giờ gần nhất mới được đẩy.
--   public.luu_push(endpoint, p256dh, auth)   người đã đăng nhập bật trên máy này (cùng máy, cùng khoá mà đang gắn người khác
--                                             thì chuyển sang người này). Chỉ endpoint của dịch vụ đẩy của trình duyệt.
--   public.xoa_push(endpoint)                 tắt trên máy này (chỉ máy của mình).
--   public.lay_push_can_gui(gioi_han)         chỉ service_role (cron): lấy và đánh dấu pushed_at cho thông báo mới, kèm các máy.
--   public.xoa_push_hong(endpoints)           chỉ service_role: xoá máy mà dịch vụ đẩy báo đã hết hạn (404 / 410).

create table if not exists public.push_subscription (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  endpoint     text not null unique check (char_length(endpoint) between 20 and 1000 and endpoint like 'https://%'),
  p256dh       text not null check (char_length(p256dh) between 20 and 200),
  auth         text not null check (char_length(auth) between 8 and 100),
  created_at   timestamptz not null default clock_timestamp()
);
create index if not exists push_subscription_user_idx on public.push_subscription (user_id, created_at);
alter table public.push_subscription enable row level security;
drop policy if exists push_subscription_select on public.push_subscription;
create policy push_subscription_select on public.push_subscription for select to authenticated using (user_id = app.uid());
revoke all on public.push_subscription from anonymous, authenticated;
grant select on public.push_subscription to authenticated;
grant all on public.push_subscription to service_role;
select app.gan_chan_chi_doc('public.push_subscription');

alter table public.notification add column if not exists pushed_at timestamptz;
create index if not exists notification_chua_day_idx on public.notification (created_at) where pushed_at is null;

create or replace function app.loi_nf3(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_nf3(text, jsonb) from public;
grant execute on function app.loi_nf3(text, jsonb) to authenticated, service_role;

create or replace function public.luu_push(p_endpoint text, p_p256dh text, p_auth text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_nf3('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf3('che_do_chi_doc'); end if;
  -- chỉ endpoint của dịch vụ đẩy của trình duyệt (Chrome / Edge / Firefox / Safari): máy chủ không gửi tới địa chỉ bất kỳ
  if p_endpoint is null or char_length(p_endpoint) not between 20 and 1000
     or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)/'
     or p_p256dh is null or char_length(p_p256dh) not between 20 and 200 or p_p256dh !~ '^[A-Za-z0-9_=-]+$'
     or p_auth is null or char_length(p_auth) not between 8 and 100 or p_auth !~ '^[A-Za-z0-9_=-]+$' then
    return app.loi_nf3('du_lieu_sai');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('push:' || v_uid::text, 0));
  insert into public.push_subscription (user_id, endpoint, p256dh, auth)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, created_at = clock_timestamp()
    -- chuyển máy sang người khác chỉ khi cùng khoá của trình duyệt (cùng máy, người khác đăng nhập); biết endpoint thôi không đủ
    where public.push_subscription.p256dh = excluded.p256dh and public.push_subscription.auth = excluded.auth;
  if not exists (select 1 from public.push_subscription where endpoint = p_endpoint and user_id = v_uid) then
    return app.loi_nf3('du_lieu_sai');
  end if;
  delete from public.push_subscription s
   where s.user_id = v_uid
     and s.id not in (select x.id from public.push_subscription x where x.user_id = v_uid order by x.created_at desc limit 10);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
                            'data', jsonb_build_object('so_may', (select count(*) from public.push_subscription where user_id = v_uid)));
end $$;
revoke all on function public.luu_push(text, text, text) from public, anonymous, authenticated;
grant execute on function public.luu_push(text, text, text) to authenticated, service_role;

create or replace function public.xoa_push(p_endpoint text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_n integer;
begin
  if v_uid is null then return app.loi_nf3('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf3('che_do_chi_doc'); end if;
  delete from public.push_subscription where user_id = v_uid and endpoint = p_endpoint;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_xoa', v_n));
end $$;
revoke all on function public.xoa_push(text) from public, anonymous, authenticated;
grant execute on function public.xoa_push(text) to authenticated, service_role;

-- Cron: khoá và đánh dấu pushed_at cho tối đa p_gioi_han thông báo mới (24 giờ) của người có ít nhất một máy, rồi trả mỗi cặp
-- (thông báo, máy). Thông báo của người không bật máy nào không bị đánh dấu (họ có thể bật sau, trong 24 giờ vẫn nhận).
create or replace function public.lay_push_can_gui(p_gioi_han integer default 300) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_kq jsonb;
begin
  with chon as (
    select n.id from public.notification n
     where n.pushed_at is null and n.created_at > now() - interval '24 hours'
       and exists (select 1 from public.push_subscription s where s.user_id = n.user_id)
     order by n.created_at
     limit greatest(0, least(coalesce(p_gioi_han, 300), 1000))
     for update skip locked
  ), danh_dau as (
    update public.notification n set pushed_at = clock_timestamp() from chon where n.id = chon.id
    returning n.id, n.user_id, n.kind, n.payload, n.org_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'notification_id', d.id, 'kind', d.kind,
           'term_name', d.payload ->> 'term_name',
           'lan', case when (d.payload ->> 'version') ~ '^[0-9]{1,6}$' then (d.payload ->> 'version')::integer end,
           'org_slug', (select o.slug from public.organization o where o.id = d.org_id),
           'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
    into v_kq
    from danh_dau d join public.push_subscription s on s.user_id = d.user_id;
  return v_kq;
end $$;
revoke all on function public.lay_push_can_gui(integer) from public, anonymous, authenticated;
grant execute on function public.lay_push_can_gui(integer) to service_role;

create or replace function public.xoa_push_hong(p_endpoints text[]) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from public.push_subscription where endpoint = any (coalesce(p_endpoints, '{}'::text[]));
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.xoa_push_hong(text[]) from public, anonymous, authenticated;
grant execute on function public.xoa_push_hong(text[]) to service_role;
