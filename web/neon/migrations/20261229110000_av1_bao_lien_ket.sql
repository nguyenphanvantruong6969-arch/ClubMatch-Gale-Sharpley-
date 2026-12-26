-- AV1 (ASVS 6.3.7): tài khoản đã có mà được thêm cách đăng nhập (vd. gắn Google) thì báo cho chủ tài khoản: một thông báo
-- trong ứng dụng và, nếu còn hạn mức, một thư. Chỉ việc chạy theo lịch (service_role) gọi. Không đặt trigger lên bảng của
-- dịch vụ đăng nhập. Bỏ qua: cách đăng nhập tạo cùng lúc với tài khoản, tài khoản vào bằng mã (email giả), email chưa
-- xác minh, liên kết cũ hơn hai ngày. Cách đăng nhập có trước khi migration chạy thì không báo (mốc v_moc). Chạy lại được.
do $do$
declare
  v_moc timestamptz := now();
begin
  execute format($f$
    create or replace function public.av1_bao_lien_ket(p_toi_da integer) returns jsonb
    language plpgsql security definer set search_path = ''
    as $ham$
    declare
      v_ngay date := (now() at time zone 'utc')::date;
      v_tran integer := least(greatest(coalesce(p_toi_da, 0), 0), 100);
      v_da   integer;
      v_muc  jsonb;
      v_n    integer;
    begin
      if app.chi_doc_dang_bat() then
        return '[]'::jsonb;
      end if;
      -- Khoá dòng hạn mức trước khi tạo thông báo: hai lượt chạy chồng nhau xếp hàng, không tạo trùng.
      insert into public.email_quota (day, sent) values (v_ngay, 0) on conflict (day) do nothing;
      select q.sent into v_da from public.email_quota q where q.day = v_ngay for update;

      insert into public.notification (user_id, kind, payload)
      select a."userId", 'cach_dang_nhap_moi', jsonb_build_object('account_id', a.id::text, 'cach', a."providerId")
        from neon_auth.account a
        join neon_auth."user" u on u.id = a."userId"
       where a."createdAt" > greatest(%L::timestamptz, now() - interval '2 days')
         and a."createdAt" > u."createdAt" + interval '10 minutes'
         and u."emailVerified"
         and u.email not like '%%@ma.clubmatch.invalid'
         and not exists (select 1 from public.notification n
                          where n.user_id = a."userId" and n.kind = 'cach_dang_nhap_moi' and n.payload ->> 'account_id' = a.id::text);

      with chon as (
        select n.id from public.notification n
         where n.kind = 'cach_dang_nhap_moi' and n.emailed_at is null and n.created_at > now() - interval '2 days'
         order by n.created_at
         limit greatest(v_tran - v_da, 0)
         for update of n skip locked
      ), danh_dau as (
        update public.notification n set emailed_at = now() from chon where n.id = chon.id
        returning n.id, n.user_id, n.kind, n.payload
      )
      -- Thư không mang tên hiển thị: tên do người giữ phiên tự đặt được.
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', d.id, 'kind', d.kind, 'email', u.email, 'ten', null, 'cach', d.payload ->> 'cach',
               'term_name', null, 'closes_at', null, 'org_slug', null, 'org_name', null)), '[]'::jsonb), count(*)
        into v_muc, v_n
        from danh_dau d
        join neon_auth."user" u on u.id = d.user_id;
      update public.email_quota set sent = sent + v_n where day = v_ngay;
      return v_muc;
    end;
    $ham$
  $f$, v_moc);
end;
$do$;

revoke all on function public.av1_bao_lien_ket(integer) from public, anonymous, authenticated;
grant execute on function public.av1_bao_lien_ket(integer) to service_role;
