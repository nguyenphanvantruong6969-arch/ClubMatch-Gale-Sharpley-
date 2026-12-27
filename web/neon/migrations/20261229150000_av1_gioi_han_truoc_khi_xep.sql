-- AV1 (ASVS 15.2.2): giới hạn số lần xếp mỗi giờ của một học kỳ chặn ngay khi xin hạt giống, trước khi động cơ chạy.
-- Chỉ thay thân hàm lay_hat_giong; chữ ký và quyền giữ nguyên. Chạy lại được.

create or replace function public.lay_hat_giong(p_term uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_loi jsonb := app.kiem_tra_xep(p_term, p_user);
  v_seed integer;
begin
  if v_loi is not null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(v_loi));
  end if;
  -- AV1 (15.2.2): giới hạn 20 lần mỗi giờ được hỏi TRƯỚC khi động cơ chạy (ghi_lan_xep vẫn hỏi lại dưới khoá).
  if (select count(*) from public.allocation_run r where r.term_id = p_term and r.created_at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'qua_nhieu_lan_xep', 'params', jsonb_build_object('toi_da', 20))));
  end if;
  -- 31 bit ngau nhien tu gen_random_uuid (nguon ngau nhien manh cua may chu), chi sinh MOT lan cho moi hoc ky.
  insert into public.term_lottery (term_id, org_id, seed)
  select t.id, t.org_id, (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint & 2147483647)::integer
  from public.term t where t.id = p_term
  on conflict (term_id) do nothing;
  select seed into v_seed from public.term_lottery where term_id = p_term;
  -- Dau van tay TRUOC khi dong co doc du lieu; ghi_lan_xep so lai de biet du lieu khong doi trong luc xep.
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('seed', v_seed, 'dau_van_tay', app.dau_van_tay_xep(p_term)));
end $$;
