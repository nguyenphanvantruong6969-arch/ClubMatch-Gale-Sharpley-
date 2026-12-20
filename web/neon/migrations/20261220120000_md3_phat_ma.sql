-- MD3: phat ma dang nhap ca nhan + cap lai. Chi may chu goi (vai service_role qua DATABASE_URL, web/src/lib/db/admin.ts);
-- ma goc sinh va bam (HMAC + pepper) o may chu Next, CSDL chi nhan ma_bam + goi_y. Khong ham nao tra ma_bam.
--
--  * app.md3_ds_phat(p_org, p_actor, p_che_do, p_lop, p_ma_hs): danh sach dong roster can ma.
--      'moi'   : moi dong chua co ma hieu_luc (ca truong).
--      'lop'   : moi dong cua lop p_lop (cap lai ca lop: ma cu se bi thu hoi).
--      'nguoi' : dong co student_code = p_ma_hs (cap lai mot nguoi).
--  * app.md3_ghi_ma(p_org, p_actor, p_che_do, p_roster[], p_bam[], p_goi_y[], p_phien_ban): MOT giao dich: thu hoi ma
--    hieu_luc cua cac dong (chi khi cap lai), them ma moi, ghi mot dong audit_log tong (khong co ma). Dong nao da co ma
--    hieu_luc o che do 'moi' (hai admin bam cung luc) -> unique_violation -> tra `thu_lai`, khong ghi gi.
--  Ca hai kiem p_actor la school_admin dang hoat dong cua truong, va tu choi khi che do chi doc (A6) dang bat.

create or replace function app.md3_kiem(p_org uuid, p_actor uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when p_org is null or p_actor is null then 'du_lieu_sai'
    when app.chi_doc_dang_bat() then 'che_do_chi_doc'
    when not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = p_actor
                     and m.role = 'school_admin' and m.status = 'active') then 'khong_du_quyen'
    when not exists (select 1 from public.organization o where o.id = p_org and o.status = 'active') then 'truong_chua_hoat_dong'
  end
$$;

create or replace function app.md3_ds_phat(p_org uuid, p_actor uuid, p_che_do text, p_lop text default null,
                                           p_ma_hs text default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_loi text := app.md3_kiem(p_org, p_actor);
  v_ds jsonb;
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', v_loi, 'params', '{}'::jsonb)));
  end if;
  if p_che_do not in ('moi', 'lop', 'nguoi')
     or (p_che_do = 'lop' and nullif(btrim(coalesce(p_lop, '')), '') is null)
     or (p_che_do = 'nguoi' and nullif(btrim(coalesce(p_ma_hs, '')), '') is null) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'ten', e.full_name, 'lop', e.class_name, 'ma_hs', e.student_code,
                                               'vai', e.vai_tro)
                            order by e.vai_tro desc, e.class_name nulls last, e.full_name, e.student_code), '[]'::jsonb)
    into v_ds
  from public.roster_entry e
  where e.org_id = p_org
    and case p_che_do
          when 'moi' then not exists (select 1 from public.ma_dang_nhap d where d.roster_id = e.id and d.trang_thai = 'hieu_luc')
          when 'lop' then e.class_name = btrim(p_lop)
          else e.student_code = btrim(p_ma_hs)
        end;
  if p_che_do <> 'moi' and jsonb_array_length(v_ds) = 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'data', v_ds, 'errors', '[]'::jsonb);
end $$;

create or replace function app.md3_ghi_ma(p_org uuid, p_actor uuid, p_che_do text, p_roster uuid[], p_bam bytea[],
                                          p_goi_y text[], p_phien_ban smallint default 1)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_loi text := app.md3_kiem(p_org, p_actor);
  n integer := coalesce(array_length(p_roster, 1), 0);
  v_thu_hoi integer := 0;
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', v_loi, 'params', '{}'::jsonb)));
  end if;
  if p_che_do not in ('moi', 'lop', 'nguoi') or n = 0 or n > 5000
     or coalesce(array_length(p_bam, 1), 0) <> n or coalesce(array_length(p_goi_y, 1), 0) <> n
     or (select count(distinct x) from unnest(p_roster) x) <> n then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  begin
    if p_che_do <> 'moi' then
      update public.ma_dang_nhap d set trang_thai = 'da_thu_hoi', thu_hoi_luc = now()
       where d.org_id = p_org and d.roster_id = any (p_roster) and d.trang_thai = 'hieu_luc';
      get diagnostics v_thu_hoi = row_count;
    end if;
    insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y, phien_ban_pepper)
    select p_org, x.r, x.b, x.g, p_phien_ban from unnest(p_roster, p_bam, p_goi_y) as x (r, b, g);
  exception
    when unique_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'thu_lai', 'params', '{}'::jsonb)));
    when foreign_key_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, p_actor, case when p_che_do = 'moi' then 'phat_ma_dang_nhap' else 'cap_lai_ma_dang_nhap' end,
          'organization', p_org, jsonb_build_object('che_do', p_che_do, 'so_ma', n, 'thu_hoi', v_thu_hoi));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('so_ma', n, 'thu_hoi', v_thu_hoi), 'errors', '[]'::jsonb);
end $$;

revoke all on function app.md3_kiem(uuid, uuid), app.md3_ds_phat(uuid, uuid, text, text, text),
  app.md3_ghi_ma(uuid, uuid, text, uuid[], bytea[], text[], smallint) from public, anonymous, authenticated;
grant execute on function app.md3_ds_phat(uuid, uuid, text, text, text),
  app.md3_ghi_ma(uuid, uuid, text, uuid[], bytea[], text[], smallint) to service_role;
grant execute on function app.md3_kiem(uuid, uuid) to service_role;
