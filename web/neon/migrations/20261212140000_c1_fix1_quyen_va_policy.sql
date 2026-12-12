-- C1-FIX1: hai sua nho cho nen C1 (20261210110000_c1_nen_xac_thuc.sql da chay tren nhanh chinh Neon nen KHONG sua tep do).
-- Idempotent: chay lai bao nhieu lan cung ra cung mot ket qua.
--
-- 1) Quyen vao vai may chu. O C1, lenh cap service_role cho vai chay migration nam TRONG khoi
--    "if not exists": vai service_role da co tu truoc (vi du nhanh Neon tao tu nhanh khac, hay chay lai) thi
--    lenh cap bi bo qua, va vai cua DATABASE_URL khong "set local role service_role" duoc nua.
--    lib/db/admin.ts (C3) va so cai tep Blob (C4) can lenh do. Nay cap MOI LAN chay (cap lai thi khong sao).
-- 2) Toc do policy. Policy goi app.uid() truc tiep thi Postgres goi ham cho TUNG dong; boc thanh
--    (select app.uid()) thi ham chay mot lan moi cau lenh (initPlan). Ket qua RLS khong doi.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
  execute format('grant service_role to %I with set true, inherit false', current_user);
end $$;

do $$
declare
  p record;
  boc constant text := '( SELECT app.uid() AS uid)';   -- cach Postgres viet lai (select app.uid())
  giu constant text := '<<c1_fix1_da_boc>>';
  q text;
  w text;
  lenh text;
begin
  -- search_path co dinh de pg_policies viet ten ham la app.uid() (co schema) va bang public khong kem schema.
  perform set_config('search_path', 'public', true);
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') like '%app.uid()%' or coalesce(with_check, '') like '%app.uid()%')
  loop
    q := replace(replace(replace(p.qual, boc, giu), 'app.uid()', boc), giu, boc);
    w := replace(replace(replace(p.with_check, boc, giu), 'app.uid()', boc), giu, boc);
    if q is distinct from p.qual or w is distinct from p.with_check then
      lenh := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
      if p.qual is not null then lenh := lenh || ' using (' || q || ')'; end if;
      if p.with_check is not null then lenh := lenh || ' with check (' || w || ')'; end if;
      execute lenh;
    end if;
  end loop;
end $$;
