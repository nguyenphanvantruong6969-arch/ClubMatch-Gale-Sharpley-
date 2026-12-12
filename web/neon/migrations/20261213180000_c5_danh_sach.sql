-- C5: danh sách CLB và danh sách lớp sau khi xếp, để in (PDF qua trình duyệt) và tải Excel cho buổi CLB đầu tiên.
--
--  danh_sach_xep(term)   đọc lần xếp đã chọn, theo phạm vi của người gọi:
--                          * admin trường / platform admin: mọi CLB, mọi lớp (ngay khi đã chọn một lần xếp, để chuẩn bị);
--                          * giáo viên CLB (club_staff): học sinh của các CLB mình phụ trách;
--                          * giáo viên chủ nhiệm (homeroom): học sinh các lớp được gán, mọi buổi (kể cả em chưa có chỗ);
--                          giáo viên chỉ thấy từ khi học kỳ PUBLISHED trở đi (kết quả chính thức).
--                        Trả tên, mã, lớp của học sinh (k: số thứ tự để gộp các buổi của một em, không phải id); không có số bốc thăm, nguyện vọng hay lý do của em khác.
--                        Không mở RLS của profile / allocation_result cho giáo viên.

create or replace function public.danh_sach_xep(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_run uuid;
  v_admin boolean;
  v_clb uuid[];
  v_lop text[];
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  v_admin := public.term_admin(p_term);
  if not v_admin then
    select coalesce(array_agg(s.club_id), '{}') into v_clb
      from public.club_staff s join public.club c on c.id = s.club_id
     where s.user_id = v_uid and c.term_id = p_term and public.has_role(t.org_id, array['club_staff']);
    if public.has_role(t.org_id, array['homeroom']) then
      select coalesce(array_agg(class_name), '{}') into v_lop
        from public.homeroom_class where org_id = t.org_id and user_id = v_uid;
    else
      v_lop := '{}';
    end if;
    if cardinality(v_clb) = 0 and cardinality(v_lop) = 0 then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    end if;
    if public.phase_rank(t.phase) < public.phase_rank('PUBLISHED') then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_cong_bo', 'params', '{}'::jsonb)));
    end if;
  end if;
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null;
  if v_run is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_chon_lan_xep', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    with hs as (
      select k.day_id, k.club_id,
             coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), '') as ten,
             coalesce(m.student_code, '') as ma,
             coalesce(m.class_name, '') as lop,
             dense_rank() over (order by m.id) as k
        from public.allocation_result k
        join public.membership m on m.id = k.membership_id
        left join public.profile p on p.user_id = m.user_id
        left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
       where k.run_id = v_run
         and (v_admin or k.club_id = any (v_clb) or m.class_name = any (v_lop))
    )
    select jsonb_build_object(
      'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
      'pham_vi', case when v_admin then 'admin' else 'giao_vien' end,
      'clb_phu_trach', case when v_admin then null else to_jsonb(v_clb) end,
      'lop_duoc_gan', case when v_admin then null else to_jsonb(v_lop) end,
      'buoi', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label) order by d.weekday nulls last, d.label)
                          from public.session_day d where d.term_id = p_term), '[]'::jsonb),
      'clb', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'day_id', c.day_id) order by c.name)
                         from public.club c where c.term_id = p_term
                          and (v_admin or c.id = any (v_clb) or exists (select 1 from hs where hs.club_id = c.id))), '[]'::jsonb),
      'hoc_sinh', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'day_id', day_id, 'club_id', club_id, 'ten', ten, 'ma', ma, 'lop', lop)
                                             order by lop, ten, ma) from hs), '[]'::jsonb))));
end $$;

revoke all on function public.danh_sach_xep(uuid) from public, anonymous, authenticated;
grant execute on function public.danh_sach_xep(uuid) to authenticated, service_role;

-- Khi công bố: báo giáo viên CLB (phụ trách CLB của học kỳ) và giáo viên chủ nhiệm (đã gán lớp) rằng danh sách đã sẵn sàng.
-- Một thông báo `danh_sach_san_sang` mỗi người mỗi học kỳ; chỉ trong ứng dụng.
create or replace function app.bao_danh_sach_san_sang() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.phase <> 'PUBLISHED' or old.phase = 'PUBLISHED' then
    return null;
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct g.user_id, new.org_id, 'danh_sach_san_sang', jsonb_build_object('term_id', new.id, 'term_name', new.name)
    from (select s.user_id from public.club_staff s join public.club c on c.id = s.club_id
           where c.term_id = new.id
          union
          select h.user_id from public.homeroom_class h where h.org_id = new.org_id) g
    join public.membership m on m.user_id = g.user_id and m.org_id = new.org_id
                             and m.role in ('club_staff', 'homeroom') and m.status = 'active'
   where exists (select 1 from public.allocation_run r where r.term_id = new.id and r.chosen_at is not null)
     and not exists (select 1 from public.notification n
                      where n.user_id = g.user_id and n.kind = 'danh_sach_san_sang'
                        and n.payload ->> 'term_id' = new.id::text);
  return null;
end $$;
revoke all on function app.bao_danh_sach_san_sang() from public;

drop trigger if exists term_bao_danh_sach on public.term;
create trigger term_bao_danh_sach after update of phase on public.term
  for each row execute function app.bao_danh_sach_san_sang();
