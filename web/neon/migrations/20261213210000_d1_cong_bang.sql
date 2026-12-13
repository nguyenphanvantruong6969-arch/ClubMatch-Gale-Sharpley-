-- D1: bảng công bằng cho một lần xếp: bao nhiêu em vào nguyện vọng 1, bao nhiêu vào một nguyện vọng nào đó, bao nhiêu
-- về CLB tự do, bao nhiêu chưa có chỗ; bao nhiêu kết quả có bốc thăm chạm tới; chia theo hạng nguyện vọng, theo buổi, theo lớp.
--
--  public.cong_bang(term, run)   admin trường / platform admin. run null -> lần xếp đã chọn; khác null -> phải thuộc học kỳ.
--                                Số thật của lần xếp (không phải mô phỏng). Đơn vị đếm: một em ở một buổi.
--                                Lớp dưới 5 lượt chỉ có tổng số (an = true), không có phân bố, để ảnh chụp màn hình không lộ
--                                kết quả của từng em.
-- Chỉ đọc; không bảng mới.

create or replace function public.cong_bang(p_term uuid, p_run uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  r public.allocation_run;
begin
  if app.uid() is null or not exists (select 1 from public.term where id = p_term) or not public.term_admin(p_term) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_run is null then
    select * into r from public.allocation_run where term_id = p_term and chosen_at is not null;
  else
    select * into r from public.allocation_run where id = p_run and term_id = p_term;
  end if;
  if r.id is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_chon_lan_xep', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    with d as (
      select k.day_id, k.club_id, k.rank, coalesce(nullif(btrim(m.class_name), ''), '') as lop,
             (k.rank = 1) as nv1,
             (k.club_id is not null and k.rank is not null) as co_nv,
             (k.club_id is not null and k.rank is null) as tu_do,
             (k.club_id is null) as chua_co,
             exists (select 1 from jsonb_array_elements(k.lines) l where l ->> 'reason' = 'LOTTERY') as cham_boc_tham,
             exists (select 1 from jsonb_array_elements(k.lines) l
                      where l ->> 'reason' = 'LOTTERY' and l ->> 'outcome' = 'ACCEPTED' and l ->> 'club_id' = k.club_id::text) as vao_nho_boc_tham
        from public.allocation_result k
        join public.membership m on m.id = k.membership_id
       where k.run_id = r.id
    ),
    nhom as (
      select lop, count(*) as n,
             count(*) filter (where nv1) as nv1, count(*) filter (where co_nv) as co_nv,
             count(*) filter (where tu_do) as tu_do, count(*) filter (where chua_co) as chua_co,
             count(*) filter (where cham_boc_tham) as cham_boc_tham, count(*) filter (where vao_nho_boc_tham) as vao_nho_boc_tham
        from d group by lop
    )
    select jsonb_build_object(
      'run', jsonb_build_object('id', r.id, 'created_at', r.created_at, 'chosen', r.chosen_at is not null),
      'tong', (select jsonb_build_object('n', count(*), 'nv1', count(*) filter (where nv1), 'co_nv', count(*) filter (where co_nv),
                                         'tu_do', count(*) filter (where tu_do), 'chua_co', count(*) filter (where chua_co),
                                         'cham_boc_tham', count(*) filter (where cham_boc_tham),
                                         'vao_nho_boc_tham', count(*) filter (where vao_nho_boc_tham),
                                         'so_em', (select count(distinct membership_id) from public.allocation_result where run_id = r.id))
                 from d),
      'theo_hang', coalesce((select jsonb_agg(jsonb_build_object('rank', rank, 'n', n) order by rank)
                               from (select rank, count(*) as n from d where co_nv group by rank) x), '[]'::jsonb),
      'theo_buoi', coalesce((select jsonb_agg(jsonb_build_object('label', s.label, 'n', x.n, 'nv1', x.nv1, 'co_nv', x.co_nv,
                                                                  'tu_do', x.tu_do, 'chua_co', x.chua_co, 'cham_boc_tham', x.cbt)
                                              order by s.weekday nulls last, s.label)
                               from (select day_id, count(*) as n, count(*) filter (where nv1) as nv1, count(*) filter (where co_nv) as co_nv,
                                            count(*) filter (where tu_do) as tu_do, count(*) filter (where chua_co) as chua_co,
                                            count(*) filter (where cham_boc_tham) as cbt
                                       from d group by day_id) x
                               join public.session_day s on s.id = x.day_id), '[]'::jsonb),
      'theo_lop', coalesce((select jsonb_agg(case when n < 5
                                                  then jsonb_build_object('lop', lop, 'n', n, 'an', true)
                                                  else jsonb_build_object('lop', lop, 'n', n, 'an', false, 'nv1', nv1, 'co_nv', co_nv,
                                                                          'tu_do', tu_do, 'chua_co', chua_co,
                                                                          'cham_boc_tham', cham_boc_tham, 'vao_nho_boc_tham', vao_nho_boc_tham) end
                                             order by lop = '', lop)
                              from nhom), '[]'::jsonb))));
end $$;

revoke all on function public.cong_bang(uuid, uuid) from public, anonymous, authenticated;
grant execute on function public.cong_bang(uuid, uuid) to authenticated, service_role;
