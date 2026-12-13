-- A6: che do chi doc (bao tri) cho toan bo ung dung.
--   * public.app_setting: mot dong duy nhat (id = true). Nguoi da dang nhap doc duoc (de hien bang thong bao; an danh khong co policy nao, luat W2), khong ai ghi thang.
--   * public.dat_che_do_chi_doc(bat, ly_do): chi platform_admin; ghi audit_log. Tra {ok, data, errors}.
--   * Trigger a0_chi_doc (BEFORE INSERT/UPDATE/DELETE, FOR EACH ROW) tren moi bang public tru app_setting:
--     khi dang bat va cau lenh den tu mot nguoi dung (co JWT: app.uid() khong null) thi bao loi 25006 'che_do_chi_doc',
--     ke ca khi ghi qua ham SECURITY DEFINER. Viec cua may chu (DATABASE_URL, service_role, migration) khong co JWT nen van chay.
--     Trigger theo dong (khong theo cau lenh) de cau UPDATE khong cham dong nao (vd. tham_gia luc dang nhap) khong bi chan.
--   * Bang moi o migration sau: goi `select app.gan_chan_chi_doc('public.<bang>');` (tests/test_a6_chi_doc.py kiem moi bang).

create table if not exists public.app_setting (
  id               boolean primary key default true check (id),
  read_only        boolean not null default false,
  read_only_reason text check (read_only_reason is null or char_length(read_only_reason) between 1 and 300),
  read_only_since  timestamptz,
  updated_by       uuid,
  updated_at       timestamptz not null default now()
);
insert into public.app_setting (id) values (true) on conflict (id) do nothing;

alter table public.app_setting enable row level security;
drop policy if exists app_setting_select on public.app_setting;
create policy app_setting_select on public.app_setting for select to authenticated using (true);
revoke all on public.app_setting from anonymous, authenticated;
grant select on public.app_setting to authenticated;
grant all on public.app_setting to service_role;

create or replace function app.chi_doc_dang_bat() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select read_only from public.app_setting where id), false)
$$;
revoke all on function app.chi_doc_dang_bat() from public;
grant execute on function app.chi_doc_dang_bat() to anonymous, authenticated, service_role;

create or replace function app.chan_khi_chi_doc() returns trigger
language plpgsql set search_path = '' as $$
begin
  if app.uid() is not null and app.chi_doc_dang_bat() then
    raise exception 'che_do_chi_doc' using errcode = '25006',
      hint = 'He thong dang bao tri o che do chi doc; thu lai sau.';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;
revoke all on function app.chan_khi_chi_doc() from public;

create or replace function app.gan_chan_chi_doc(p_bang regclass) returns void
language plpgsql set search_path = '' as $$
begin
  execute format('drop trigger if exists a0_chi_doc on %s', p_bang);
  execute format('create trigger a0_chi_doc before insert or update or delete on %s '
                 'for each row execute function app.chan_khi_chi_doc()', p_bang);
end $$;
revoke all on function app.gan_chan_chi_doc(regclass) from public;

do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as bang
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname <> 'app_setting'
  loop
    perform app.gan_chan_chi_doc(r.bang);
  end loop;
end $$;

create or replace function public.dat_che_do_chi_doc(p_bat boolean, p_ly_do text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_ly_do text := nullif(btrim(coalesce(p_ly_do, '')), '');
  v_truoc public.app_setting;
begin
  if v_uid is null or not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_bat is null or (v_ly_do is not null and char_length(v_ly_do) > 300) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  select * into v_truoc from public.app_setting where id for update;
  -- Nhat ky ghi khi he thong con mo: truoc khi bat, sau khi tat.
  if p_bat then
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
    values (null, v_uid, 'dat_che_do_chi_doc', 'app_setting', null,
            jsonb_build_object('read_only', v_truoc.read_only), jsonb_build_object('read_only', true, 'reason', v_ly_do));
  end if;
  update public.app_setting
     set read_only = p_bat,
         read_only_reason = case when p_bat then v_ly_do end,
         read_only_since = case when p_bat then coalesce(case when v_truoc.read_only then v_truoc.read_only_since end, now()) end,
         updated_by = v_uid,
         updated_at = now()
   where id;
  if not p_bat then
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
    values (null, v_uid, 'dat_che_do_chi_doc', 'app_setting', null,
            jsonb_build_object('read_only', v_truoc.read_only), jsonb_build_object('read_only', false));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('read_only', p_bat, 'reason', case when p_bat then v_ly_do end));
end $$;

revoke all on function public.dat_che_do_chi_doc(boolean, text) from public, anonymous, authenticated;
grant execute on function public.dat_che_do_chi_doc(boolean, text) to authenticated, service_role;
