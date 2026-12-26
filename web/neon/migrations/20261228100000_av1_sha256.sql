-- AV1 (ASVS 11.4.1): bỏ MD5 ở bốn hàm. Chỉ thay biểu thức băm; phần còn lại của mỗi hàm giữ nguyên bản mới nhất.
--  * muối cam kết hạt giống (BM4): vẫn 64 ký tự hex, lấy thẳng từ gen_random_uuid. Cam kết đã ghi không đổi.
--  * chuỗi "mật khẩu vô hiệu" của người dùng bóng (MD4): vẫn đúng dạng "32 hex:128 hex", không ứng với mật khẩu nào.
--  * thứ tự ẩn danh ở bảng điểm thử thách: SHA-256 thay MD5 (thứ tự các dòng ẩn danh đang chấm sẽ đổi một lần).
--  * biểu thức sinh hạt giống (lay_hat_giong và trigger cam kết): 8 hex đầu của UUID v4 (ngẫu nhiên hoàn toàn) thay cho 8 hex
--    của MD5. Vẫn 0..2147483647. Truong duyệt ngày 26/12/2026. Hạt giống, muối, cam kết đã ghi trong term_lottery không đổi.

create or replace function app.cam_ket_hat_giong() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_muoi text := encode(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()), 'hex');
begin
  if new.phase = 'OPEN' and old.phase is distinct from 'OPEN'
     and not exists (select 1 from public.term_lottery l where l.term_id = new.id) then
    -- ĐÚNG biểu thức của lay_hat_giong (C1): 31 bit ngẫu nhiên từ gen_random_uuid. Không đổi cách chọn hạt giống.
    insert into public.term_lottery (term_id, org_id, seed, muoi, cam_ket, cam_ket_luc)
    select x.term_id, x.org_id, x.seed, v_muoi, app.bam_cam_ket(x.seed, x.term_id, v_muoi), now()
    from (select new.id as term_id, new.org_id as org_id,
                 (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint & 2147483647)::integer as seed) x
    on conflict (term_id) do nothing;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    select new.org_id, app.uid(), 'cam_ket_hat_giong', 'term', new.id, jsonb_build_object('cam_ket', l.cam_ket)
    from public.term_lottery l where l.term_id = new.id and l.cam_ket is not null;
  end if;
  return null;
end $$;

-- Bản gốc: 20261213140000_c1_phan_bo.sql. Quyền và chủ sở hữu giữ nguyên qua create or replace.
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

create or replace function app.md4_mat_khau_vo_hieu() returns text
language sql volatile set search_path = ''
as $$ select replace(gen_random_uuid()::text, '-', '') || ':'
             || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
             || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

CREATE OR REPLACE FUNCTION public.bang_diem_thu_thach(p_challenge uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ch public.challenge%rowtype; cl public.club%rowtype; out_ jsonb; mo boolean;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  select * into cl from public.club where id = ch.club_id;
  mo := public.w4_danh_tinh_mo(p_challenge);
  select coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', case when mo then r.mid end, 'student_code', case when mo then r.student_code end,
           'full_name', case when mo then r.full_name else '' end, 'class_name', case when mo then r.class_name end,
           'attempt_no', r.attempt_no, 'final_score', r.final_score, 'source', r.source,
           'status', case
               when r.final_score is not null then case when r.final_score < ch.pass_mark then 'BELOW_PASS' else 'GRADED' end
               when r.attempt_no is null then 'NOT_ATTEMPTED'
               when not r.submitted then 'IN_PROGRESS'
               else 'PENDING' end)
         order by case when mo then r.student_code end, case when mo then r.mid end, encode(sha256(convert_to(r.mid::text || p_challenge::text, 'UTF8')), 'hex')), '[]'::jsonb) into out_
  from (
    select m.id as mid, m.student_code, coalesce(app.ten_hs(m.id), '') as full_name, m.class_name,
           l.attempt_no, (l.submitted_at is not null) as submitted, s.final_score, s.source
      from public.membership m
      join public.term x on x.org_id = m.org_id and x.id = cl.term_id
      left join public.profile p on p.user_id = m.user_id
      left join lateral (select t.attempt_no, t.submitted_at from public.attempt t
                          where t.challenge_id = ch.id and t.membership_id = m.id order by t.attempt_no desc limit 1) l on true
      left join public.score s on s.challenge_id = ch.id and s.membership_id = m.id
     where m.role = 'student' and m.status = 'active'
       and (exists (select 1 from public.preference f join public.registration g on g.id = f.registration_id
                     where g.membership_id = m.id and f.club_id = cl.id)
            or l.attempt_no is not null or s.final_score is not null)
  ) r;
  return jsonb_build_object('ok', true, 'data', out_, 'errors', '[]'::jsonb);
end $function$;
