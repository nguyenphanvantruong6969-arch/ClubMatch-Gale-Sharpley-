-- QL1: «Tình hình CLB» — trang CHỈ ĐỌC cho admin trường: tỉ lệ có mặt, xu hướng, CLB lâu chưa ghi điểm danh.
--
--  public.tinh_hinh_clb(term)   mỗi CLB: sĩ số hiện tại, số buổi, buổi cuối, số lượt theo trạng thái, tỉ lệ có mặt, tỉ lệ 3 buổi
--                               gần nhất và 3 buổi trước đó, số em vắng không phép >= 2 trong 3 buổi, và các cờ "cần xem".
--  Cờ: lau_chua_diem_danh | giam | nhieu_hoc_sinh_vang. Ngưỡng nằm ở MỘT chỗ (khối declare bên dưới).
-- Thiếu điểm danh nghĩa là CHƯA ĐƯỢC GHI, không phải CLB không hoạt động.
-- Không ghi gì; không có số nào ở đây được đưa vào phân bổ (CLAUDE.md rule 2).

create or replace function app.loi_ql1(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_ql1(text, jsonb) from public;
grant execute on function app.loi_ql1(text, jsonb) to authenticated, service_role;

create or replace function public.tinh_hinh_clb(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  -- ngưỡng cờ
  c_ngay_lau    constant integer := 14;    -- số ngày không ghi điểm danh
  c_buoi_xet    constant integer := 3;     -- số buổi mỗi nửa để so xu hướng
  c_giam        constant numeric := 0.15;  -- giảm 15 điểm phần trăm
  c_vang_em     constant integer := 3;     -- ít nhất từng này học sinh hay vắng
  c_vang_ti_le  constant numeric := 0.20;  -- và ít nhất 20 % sĩ số
  c_vang_buoi   constant integer := 2;     -- "hay vắng": vắng không phép >= 2 trong 3 buổi (D6)
  t           public.term;
  v_hom_nay   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_cong_bo   date;
  v_tu        date;
  v_den       date;
  v_clb       jsonb;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null or not public.term_admin(p_term) then return app.loi_ql1('khong_du_quyen'); end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED') then return app.loi_ql1('sai_giai_doan_cho'); end if;
  -- ngày công bố ĐẦU TIÊN (như BS1); không có thì không đoán
  select (min(a.at) at time zone 'Asia/Ho_Chi_Minh')::date into v_cong_bo
    from public.audit_log a
   where a.action = 'chuyen_giai_doan' and a.entity = 'term' and a.entity_id = p_term and a.after ->> 'phase' = 'PUBLISHED';
  select k.tu, k.den into v_tu, v_den from public.term_calendar k where k.term_id = p_term;

  with cho as (
    select h.club_id, h.membership_id from app.cho_hien_tai(p_term) h where h.club_id is not null
  ), si_so as (
    select x.club_id, count(*)::integer as so_em,
           count(*) filter (where app.vang_gan_day(x.club_id, x.membership_id) >= c_vang_buoi)::integer as so_em_hay_vang
      from cho x group by x.club_id
  ), buoi as (
    select s.id, s.club_id, s.ngay, row_number() over (partition by s.club_id order by s.ngay desc) as thu_tu
      from public.attendance_session s where s.term_id = p_term
  ), buoi_tong as (
    select b.club_id, count(*)::integer as so_buoi, max(b.ngay) as buoi_cuoi from buoi b group by b.club_id
  ), diem as (
    select b.club_id,
           count(*) filter (where k.trang_thai = 'co_mat')::integer as co_mat,
           count(*) filter (where k.trang_thai = 'vang')::integer as vang,
           count(*) filter (where k.trang_thai = 'vang_phep')::integer as vang_phep,
           count(*) as tat_ca,
           count(*) filter (where b.thu_tu <= c_buoi_xet) as cuoi_tat_ca,
           count(*) filter (where b.thu_tu <= c_buoi_xet and k.trang_thai = 'co_mat') as cuoi_co_mat,
           count(*) filter (where b.thu_tu > c_buoi_xet and b.thu_tu <= 2 * c_buoi_xet) as truoc_tat_ca,
           count(*) filter (where b.thu_tu > c_buoi_xet and b.thu_tu <= 2 * c_buoi_xet and k.trang_thai = 'co_mat') as truoc_co_mat
      from buoi b join public.attendance_mark k on k.session_id = b.id group by b.club_id
  ), dong as (
    select c.id, c.name, d.label as buoi,
           coalesce(s.so_em, 0) as so_em, coalesce(s.so_em_hay_vang, 0) as so_em_hay_vang,
           coalesce(bt.so_buoi, 0) as so_buoi, bt.buoi_cuoi,
           coalesce(m.co_mat, 0) as co_mat, coalesce(m.vang, 0) as vang, coalesce(m.vang_phep, 0) as vang_phep,
           m.co_mat::numeric / nullif(m.tat_ca, 0) as ti_le,
           case when bt.so_buoi >= 2 * c_buoi_xet then m.cuoi_co_mat::numeric / nullif(m.cuoi_tat_ca, 0) end as cuoi,
           case when bt.so_buoi >= 2 * c_buoi_xet then m.truoc_co_mat::numeric / nullif(m.truoc_tat_ca, 0) end as truoc,
           -- mốc đếm: buổi cuối, chưa có thì ngày công bố; lịch sinh hoạt bắt đầu muộn hơn thì đếm từ đó
           case when coalesce(bt.buoi_cuoi, v_cong_bo) is null then null
                else greatest(coalesce(bt.buoi_cuoi, v_cong_bo), v_tu) end as moc
      from public.club c
      join public.session_day d on d.id = c.day_id
      left join si_so s on s.club_id = c.id
      left join buoi_tong bt on bt.club_id = c.id
      left join diem m on m.club_id = c.id
     where c.term_id = p_term
  ), co_dong as (
    select x.*, array_remove(array[
             case when x.so_em > 0 and t.phase <> 'ARCHIVED' and (v_tu is null or v_hom_nay between v_tu and v_den)
                       and v_hom_nay - x.moc >= c_ngay_lau then 'lau_chua_diem_danh' end,
             case when x.truoc - x.cuoi >= c_giam then 'giam' end,
             case when x.so_em_hay_vang >= c_vang_em and x.so_em_hay_vang >= x.so_em * c_vang_ti_le then 'nhieu_hoc_sinh_vang' end
           ], null) as co
      from dong x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', y.id, 'name', y.name, 'buoi', y.buoi, 'so_em', y.so_em, 'so_buoi', y.so_buoi, 'buoi_cuoi', y.buoi_cuoi,
           'co_mat', y.co_mat, 'vang', y.vang, 'vang_phep', y.vang_phep,
           'ti_le', round(y.ti_le, 4), 'ti_le_3_cuoi', round(y.cuoi, 4), 'ti_le_3_truoc', round(y.truoc, 4),
           'so_em_hay_vang', y.so_em_hay_vang, 'so_ngay', v_hom_nay - y.moc, 'co', to_jsonb(y.co))
         -- CLB cần xem lên trước, sau đó theo tên: không xếp hạng
         order by (cardinality(y.co) = 0), y.name, y.id), '[]'::jsonb)
    into v_clb from co_dong y;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase), 'clb', v_clb));
end $$;

revoke all on function public.tinh_hinh_clb(uuid) from public, anonymous, authenticated;
grant execute on function public.tinh_hinh_clb(uuid) to authenticated, service_role;
