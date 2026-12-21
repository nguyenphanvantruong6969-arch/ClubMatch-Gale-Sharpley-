-- MD3: phat ma dang nhap ca nhan + cap lai. Chi may chu goi (vai service_role qua DATABASE_URL, web/src/lib/db/admin.ts);
-- ma goc sinh va bam (HMAC + pepper) o may chu Next, CSDL chi nhan ma_bam + goi_y. Khong ham nao tra ma_bam.
--
--  * app.md3_ds_phat(p_org, p_actor, p_che_do, p_lop, p_ma_hs): danh sach dong roster can ma.
--      'moi'   : moi dong chua co ma hieu_luc (ca truong).
--      'lop'   : moi dong cua lop p_lop (cap lai ca lop: ma cu se bi thu hoi).
--      'nguoi' : dong co student_code = p_ma_hs (cap lai mot nguoi).
--      Moi dong kem `ma_cu` (id ma dang hieu_luc, neu co). Che do 'moi' toi da 2000 dong moi lan (PDF < 4,5 MB cua
--      Vercel); bam tiep de phat phan con lai.
--  * app.md3_ghi_ma(p_org, p_actor, p_che_do, p_roster[], p_bam[], p_goi_y[], p_cu[], p_phien_ban): MOT giao dich: thu hoi
--    DUNG cac ma p_cu da thay luc doc (chi khi cap lai), them ma moi, ghi mot dong audit_log tong (khong co ma). Neu giua
--    luc doc va luc ghi da co ai phat/cap lai (bam hai lan, hai admin) -> tra `thu_lai`, khong ghi gi: khong bao gio thu
--    hoi ma vua phat trong mot PDF khac. May chu dung PDF TRUOC khi goi ham nay, nen dung PDF loi thi khong ghi gi.
--  * app.audit_ma_dang_nhap (MD2) ghi nguoi lam tu app.nguoi_lam khi khong co JWT (loi goi cua may chu).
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
  if p_che_do is null or p_che_do not in ('moi', 'lop', 'nguoi')
     or (p_che_do = 'lop' and nullif(btrim(coalesce(p_lop, '')), '') is null)
     or (p_che_do = 'nguoi' and nullif(btrim(coalesce(p_ma_hs, '')), '') is null) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'ten', x.full_name, 'lop', x.class_name, 'ma_hs', x.student_code,
                                               'vai', x.vai_tro, 'ma_cu', x.ma_cu)
                            order by x.vai_tro desc, x.class_name nulls last, x.full_name, x.student_code), '[]'::jsonb)
    into v_ds
  from (
    select e.id, e.full_name, e.class_name, e.student_code, e.vai_tro, d.id as ma_cu
    from public.roster_entry e
    left join public.ma_dang_nhap d on d.roster_id = e.id and d.trang_thai = 'hieu_luc'
    where e.org_id = p_org
      and case p_che_do
            when 'moi' then d.id is null
            when 'lop' then e.class_name = btrim(p_lop)
            else e.student_code = btrim(p_ma_hs)
          end
    order by e.vai_tro desc, e.class_name nulls last, e.full_name, e.student_code
    limit 2000
  ) x;
  if p_che_do <> 'moi' and jsonb_array_length(v_ds) = 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'data', v_ds, 'errors', '[]'::jsonb);
end $$;

create or replace function app.md3_ghi_ma(p_org uuid, p_actor uuid, p_che_do text, p_roster uuid[], p_bam bytea[],
                                          p_goi_y text[], p_cu uuid[], p_phien_ban smallint default 1)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_loi text := app.md3_kiem(p_org, p_actor);
  n integer := coalesce(array_length(p_roster, 1), 0);
  v_thu_hoi integer := 0;
  v_can_thu_hoi integer := coalesce((select count(distinct x) from unnest(p_cu) x where x is not null), 0);
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', v_loi, 'params', '{}'::jsonb)));
  end if;
  if p_che_do is null or p_che_do not in ('moi', 'lop', 'nguoi') or n = 0 or n > 2000
     or (p_che_do = 'moi' and v_can_thu_hoi > 0)
     or coalesce(array_length(p_bam, 1), 0) <> n or coalesce(array_length(p_goi_y, 1), 0) <> n
     or (select count(distinct x) from unnest(p_roster) x) <> n then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  perform set_config('app.nguoi_lam', p_actor::text, true);
  begin
    if v_can_thu_hoi > 0 then
      -- chi thu hoi dung ma da thay luc doc, va chi khi ma do thuoc mot dong dang duoc cap lai
      update public.ma_dang_nhap d set trang_thai = 'da_thu_hoi', thu_hoi_luc = now()
       where d.org_id = p_org and d.id = any (p_cu) and d.roster_id = any (p_roster) and d.trang_thai = 'hieu_luc';
      get diagnostics v_thu_hoi = row_count;
      if v_thu_hoi <> v_can_thu_hoi then
        raise exception using errcode = 'MD301';   -- da co nguoi doi ma giua chung: huy ca khoi
      end if;
    end if;
    insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y, phien_ban_pepper)
    select p_org, x.r, x.b, x.g, p_phien_ban from unnest(p_roster, p_bam, p_goi_y) as x (r, b, g);
  exception
    when unique_violation or sqlstate 'MD301' then
      perform set_config('app.nguoi_lam', '', true);
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'thu_lai', 'params', '{}'::jsonb)));
    when foreign_key_violation then
      perform set_config('app.nguoi_lam', '', true);
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, p_actor, case when p_che_do = 'moi' then 'phat_ma_dang_nhap' else 'cap_lai_ma_dang_nhap' end,
          'organization', p_org, jsonb_build_object('che_do', p_che_do, 'so_ma', n, 'thu_hoi', v_thu_hoi));
  perform set_config('app.nguoi_lam', '', true);
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('so_ma', n, 'thu_hoi', v_thu_hoi), 'errors', '[]'::jsonb);
end $$;

revoke all on function app.md3_kiem(uuid, uuid), app.md3_ds_phat(uuid, uuid, text, text, text),
  app.md3_ghi_ma(uuid, uuid, text, uuid[], bytea[], text[], uuid[], smallint) from public, anonymous, authenticated;
grant execute on function app.md3_ds_phat(uuid, uuid, text, text, text),
  app.md3_ghi_ma(uuid, uuid, text, uuid[], bytea[], text[], uuid[], smallint) to service_role;
grant execute on function app.md3_kiem(uuid, uuid) to service_role;

-- Nhat ky ma_dang_nhap (thay ban MD2): nguoi lam = app.uid() (co JWT) hoac app.nguoi_lam do md3_ghi_ma dat (may chu).
create or replace function app.audit_ma_dang_nhap() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) - 'ma_bam' end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) - 'ma_bam' end;
  r     jsonb := coalesce(r_new, r_old);
  v_ai  text := nullif(current_setting('app.nguoi_lam', true), '');
begin
  if tg_op = 'UPDATE' and (r_old - 'dung_lan_cuoi') = (r_new - 'dung_lan_cuoi') then
    return null;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values ((r ->> 'org_id')::uuid,
          coalesce(app.uid(), case when v_ai ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_ai::uuid end),
          lower(tg_op), 'ma_dang_nhap', (r ->> 'id')::uuid, r_old, r_new);
  return null;
end $$;
revoke all on function app.audit_ma_dang_nhap() from public, anonymous, authenticated;
