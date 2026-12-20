-- BM5: chuỗi băm cho audit_log. Mỗi dòng MỚI giữ băm của dòng liền trước (cùng trường), nên sửa hay xoá một dòng giữa chuỗi
-- làm đứt mọi băm sau nó và `kiem_chuoi_audit` chỉ ra chỗ đứt.
--
--  * Một chuỗi cho mỗi trường (org_id; dòng không có trường dùng chuỗi riêng): khoá cố vấn theo trường xếp hàng các lần ghi cùng
--    trường tới hết giao dịch, nên "dòng liền trước" luôn rõ, còn các trường khác không phải chờ nhau.
--  * chuoi_so = số thứ tự trong chuỗi (1, 2, ...), gán DƯỚI khoá (id identity lấy trước trigger nên không dùng id để xếp chuỗi).
--  * bam = SHA-256 của bản ghi chuẩn hoá: mỗi trường ghi dạng "độ_dài:giá_trị" (không nhầm ranh giới), thời điểm theo UTC,
--    jsonb ở dạng văn bản chuẩn của Postgres; null ghi là "-" (khác chuỗi rỗng "0:").
--    Tính lại ngoài Postgres: lấy before/after đúng dạng văn bản `jsonb::text` của Postgres (khoảng trắng, thứ tự khoá đã chuẩn hoá),
--    không tự in lại JSON (tests/test_bm5_chuoi_bam.py C5 làm mẫu).
--  * Khoá cố vấn mới giữ tới hết giao dịch: một giao dịch ghi nhật ký cho NHIỀU trường (vd. quét lời mời hết hạn của cron) giữ khoá
--    của từng trường tới cuối; hai giao dịch như vậy chạy song song theo thứ tự trường ngược nhau có thể gặp deadlock (40P01, Postgres
--    huỷ một bên, thử lại được). Hiện chỉ cron làm vậy và chạy một lượt một lúc.
--  * Chỉ thêm: dòng CŨ (trước migration) giữ nguyên, ba cột mới để null, không UPDATE dòng nào. Trigger chỉ-thêm cũ vẫn chặn sửa/xoá.
--  * Giới hạn: xoá vài dòng CUỐI chuỗi không để lại dấu trong chính chuỗi. `kiem_chuoi_audit` trả băm đầu chuỗi (dong_cuoi) để ghi
--    ra ngoài (biên bản, bản sao lưu) và so lần sau.

alter table public.audit_log add column if not exists chuoi_so bigint;
alter table public.audit_log add column if not exists bam_truoc text check (bam_truoc is null or bam_truoc ~ '^[0-9a-f]{64}$');
alter table public.audit_log add column if not exists bam text check (bam is null or bam ~ '^[0-9a-f]{64}$');
create unique index if not exists audit_log_chuoi_uq
  on public.audit_log ((coalesce(org_id, '00000000-0000-0000-0000-000000000000'::uuid)), chuoi_so) where chuoi_so is not null;

create or replace function app.audit_truong(p text) returns text
language sql immutable set search_path = ''
as $$ select case when p is null then '-' else char_length(p)::text || ':' || p end $$;

create or replace function app.audit_bam(p_chuoi_so bigint, p_bam_truoc text, p_id bigint, p_org uuid, p_actor uuid, p_action text,
                                         p_entity text, p_entity_id uuid, p_before jsonb, p_after jsonb, p_at timestamptz)
returns text
language sql stable set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws('|',
    app.audit_truong(p_chuoi_so::text), app.audit_truong(p_bam_truoc), app.audit_truong(p_id::text),
    app.audit_truong(p_org::text), app.audit_truong(p_actor::text), app.audit_truong(p_action), app.audit_truong(p_entity),
    app.audit_truong(p_entity_id::text), app.audit_truong(p_before::text), app.audit_truong(p_after::text),
    app.audit_truong(to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))), 'UTF8')), 'hex')
$$;
revoke all on function app.audit_truong(text), app.audit_bam(bigint, text, bigint, uuid, uuid, text, text, uuid, jsonb, jsonb, timestamptz)
  from public, anonymous;

create or replace function app.audit_noi_chuoi() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_khoa uuid := coalesce(new.org_id, '00000000-0000-0000-0000-000000000000'::uuid);
  v_so bigint;
  v_bam text;
begin
  perform pg_advisory_xact_lock(hashtextextended('bm5_audit:' || v_khoa::text, 0));
  select a.chuoi_so, a.bam into v_so, v_bam from public.audit_log a
   where coalesce(a.org_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_khoa and a.chuoi_so is not null
   order by a.chuoi_so desc limit 1;
  -- Người ghi không tự đặt được ba cột này: trigger luôn ghi đè.
  new.chuoi_so := coalesce(v_so, 0) + 1;
  new.bam_truoc := coalesce(v_bam, repeat('0', 64));
  new.bam := app.audit_bam(new.chuoi_so, new.bam_truoc, new.id, new.org_id, new.actor_id, new.action, new.entity,
                           new.entity_id, new.before, new.after, new.at);
  return new;
end $$;
revoke all on function app.audit_noi_chuoi() from public, anonymous;

-- Tên bắt đầu "zz_" để chạy SAU mọi trigger BEFORE INSERT khác (Postgres chạy theo thứ tự tên): băm đúng dòng được lưu.
drop trigger if exists zz_audit_log_noi_chuoi on public.audit_log;
create trigger zz_audit_log_noi_chuoi before insert on public.audit_log
  for each row execute function app.audit_noi_chuoi();

-- Kiểm một chuỗi: số thứ tự liền nhau từ 1, mỗi bam_truoc bằng bam dòng trước, mỗi bam tính lại khớp. Trả chỗ đứt đầu tiên.
create or replace function app.kiem_chuoi(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a record;
  v_khoa uuid := coalesce(p_org, '00000000-0000-0000-0000-000000000000'::uuid);
  v_mong bigint := 1;
  v_truoc text := repeat('0', 64);
  v_n bigint := 0;
  v_dut jsonb := null;
begin
  for a in select * from public.audit_log x
            where coalesce(x.org_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_khoa and x.chuoi_so is not null
            order by x.chuoi_so loop
    v_n := v_n + 1;
    if v_dut is null then
      if a.chuoi_so <> v_mong then
        v_dut := jsonb_build_object('chuoi_so', v_mong, 'ly_do', 'thieu_dong');
      elsif a.bam_truoc <> v_truoc then
        v_dut := jsonb_build_object('chuoi_so', a.chuoi_so, 'id', a.id, 'ly_do', 'sai_bam_truoc');
      elsif a.bam <> app.audit_bam(a.chuoi_so, a.bam_truoc, a.id, a.org_id, a.actor_id, a.action, a.entity, a.entity_id,
                                   a.before, a.after, a.at) then
        v_dut := jsonb_build_object('chuoi_so', a.chuoi_so, 'id', a.id, 'ly_do', 'sai_noi_dung');
      end if;
    end if;
    v_mong := a.chuoi_so + 1;
    v_truoc := a.bam;
  end loop;
  return jsonb_build_object(
    'hop_le', v_dut is null,
    'so_dong', v_n,
    'dong_cu_chua_noi', (select count(*) from public.audit_log x
                          where coalesce(x.org_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_khoa and x.chuoi_so is null),
    'dong_cuoi', case when v_n > 0 then jsonb_build_object('chuoi_so', v_mong - 1, 'bam', v_truoc) end,
    'dut', v_dut);
end $$;
revoke all on function app.kiem_chuoi(uuid) from public, anonymous, authenticated;
grant execute on function app.kiem_chuoi(uuid) to service_role;

-- Quản trị trường kiểm chuỗi của trường mình (cùng người được đọc nhật ký của trường).
create or replace function public.kiem_chuoi_audit(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if p_org is null or not public.has_role(p_org, array['school_admin']) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', app.kiem_chuoi(p_org));
end $$;
revoke all on function public.kiem_chuoi_audit(uuid) from public, anonymous;
grant execute on function public.kiem_chuoi_audit(uuid) to authenticated, service_role;
