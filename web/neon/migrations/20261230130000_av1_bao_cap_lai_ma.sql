-- AV1 (ASVS 6.3.7): nhà trường cấp lại mã đăng nhập thì chủ tài khoản được một thông báo trong ứng dụng và, nếu còn hạn mức
-- và có email thật đã xác minh, một thư. Không đổi việc cấp mã: lỗi khi ghi thông báo chỉ thành cảnh báo. Chạy lại được.
create or replace function app.av1_bao_cap_lai() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.ma_dang_nhap m where m.roster_id = new.roster_id and m.id <> new.id) then
    begin
      insert into public.notification (user_id, org_id, kind, payload)
      select r.claimed_by, r.org_id, 'cap_lai_ma', jsonb_build_object('ma_id', new.id::text)
        from public.roster_entry r where r.id = new.roster_id and r.claimed_by is not null;
    exception when others then
      raise warning 'av1_bao_cap_lai: % %', sqlstate, sqlerrm;
    end;
  end if;
  return null;
end $$;
revoke all on function app.av1_bao_cap_lai() from public, anonymous;
drop trigger if exists ma_dang_nhap_bao_cap_lai on public.ma_dang_nhap;
create trigger ma_dang_nhap_bao_cap_lai after insert on public.ma_dang_nhap
  for each row execute function app.av1_bao_cap_lai();

create or replace function public.av1_thu_cap_lai_ma(p_toi_da integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ngay date := (now() at time zone 'utc')::date;
  v_tran integer := least(greatest(coalesce(p_toi_da, 0), 0), 100);
  v_da integer; v_muc jsonb; v_n integer;
begin
  if app.chi_doc_dang_bat() then
    return '[]'::jsonb;
  end if;
  insert into public.email_quota (day, sent) values (v_ngay, 0) on conflict (day) do nothing;
  select q.sent into v_da from public.email_quota q where q.day = v_ngay for update;
  with chon as (
    select n.id from public.notification n join neon_auth."user" u on u.id = n.user_id
     where n.kind = 'cap_lai_ma' and n.emailed_at is null and n.created_at > now() - interval '2 days'
       and u."emailVerified" and u.email not like '%@ma.clubmatch.invalid'
     order by n.created_at -- Riêng thư này tối đa 30 mỗi ngày, để không lấy hết hạn mức của thư nhắc hạn.
     limit least(greatest(v_tran - v_da, 0), greatest(30 - (select count(*) from public.notification d
             where d.kind = 'cap_lai_ma' and d.emailed_at >= v_ngay::timestamp at time zone 'utc'), 0))
     for update of n skip locked
  ), danh_dau as (
    update public.notification n set emailed_at = now() from chon where n.id = chon.id returning n.id, n.user_id, n.kind
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'email', u.email, 'ten', null, 'term_name', null,
           'closes_at', null, 'org_slug', null, 'org_name', null)), '[]'::jsonb), count(*)
    into v_muc, v_n
    from danh_dau d join neon_auth."user" u on u.id = d.user_id;
  update public.email_quota set sent = sent + v_n where day = v_ngay;
  return v_muc;
end $$;
revoke all on function public.av1_thu_cap_lai_ma(integer) from public, anonymous, authenticated;
grant execute on function public.av1_thu_cap_lai_ma(integer) to service_role;
