-- AV1 (ASVS 7.4.5): quản trị trường đóng phiên đăng nhập của một người, hay của mọi người trong trường mình. Không bao giờ
-- đóng phiên của quản trị nền tảng, của người còn hoạt động ở trường khác, hay của chính người bấm (khi đóng cả trường).
-- Token đã cấp còn hiệu lực tới khi hết hạn. Web ẩn phần này khi migration chưa chạy. Chạy lại được.
create or replace function app.phien_dong_duoc(p_user uuid, p_org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.platform_admin a where a.user_id = p_user)
     and not exists (select 1 from public.membership m where m.user_id = p_user and m.status = 'active' and m.org_id <> p_org)
$$;
revoke all on function app.phien_dong_duoc(uuid, uuid) from public, anonymous, authenticated;

create or replace function public.phien_truong_co(p_org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.has_role(p_org, array['school_admin']) $$;
revoke all on function public.phien_truong_co(uuid) from public, anonymous;
grant execute on function public.phien_truong_co(uuid) to authenticated, service_role;

create or replace function public.dong_phien_truong(p_org uuid, p_pham_vi text, p_ai text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_toi uuid := app.uid();
  v_ai text := nullif(lower(btrim(coalesce(p_ai, ''))), '');
  v_ds uuid[];
  v_n integer;
  v_loi text;
begin
  if v_toi is null then v_loi := 'khong_dang_nhap';
  elsif p_org is null or not public.has_role(p_org, array['school_admin'])
     or not exists (select 1 from public.organization o where o.id = p_org and o.status = 'active') then v_loi := 'khong_du_quyen';
  elsif app.chi_doc_dang_bat() then v_loi := 'che_do_chi_doc';
  -- Phạm vi phải nói rõ: để trống ô tên không bao giờ thành đóng cả trường.
  elsif p_pham_vi is null or p_pham_vi not in ('mot_nguoi', 'ca_truong')
     or (p_pham_vi = 'mot_nguoi') <> (v_ai is not null) then v_loi := 'du_lieu_sai';
  end if;
  if v_loi is null then
    select array_agg(distinct m.user_id) into v_ds
      from public.membership m join neon_auth."user" u on u.id = m.user_id
     where m.org_id = p_org and m.status = 'active'
       and (v_ai is null or lower(m.student_code) = v_ai or lower(u.email) = v_ai);
    if v_ds is null then v_loi := 'khong_tim_thay';
    elsif v_ai is not null and not app.phien_dong_duoc(v_ds[1], p_org) then v_loi := 'phien_khong_dong_duoc';
    end if;
  end if;
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', v_loi, 'params', '{}'::jsonb)));
  end if;
  delete from neon_auth.session s
   where s."userId" = any (v_ds) and app.phien_dong_duoc(s."userId", p_org) and (v_ai is not null or s."userId" <> v_toi);
  get diagnostics v_n = row_count;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, v_toi, 'dong_phien', 'organization', p_org,
          jsonb_build_object('pham_vi', p_pham_vi, 'so_phien', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('so', v_n));
end $$;
revoke all on function public.dong_phien_truong(uuid, text, text) from public, anonymous;
grant execute on function public.dong_phien_truong(uuid, text, text) to authenticated, service_role;
