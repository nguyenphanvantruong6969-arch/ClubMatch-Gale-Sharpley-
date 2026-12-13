-- C3: phản hồi sau khi xem kết quả: ba câu hỏi một chạm (dữ liệu THẬT cho báo cáo VISEF, thu đúng lúc học sinh quan tâm).
--
--  result_feedback          mỗi học sinh mỗi học kỳ một dòng; ba câu, mỗi câu 1..3 (null = chưa trả lời):
--                             hai_long   bạn thấy kết quả thế nào?   1 chưa hài lòng · 2 tạm được · 3 hài lòng
--                             hieu       bạn hiểu vì sao có kết quả? 1 chưa hiểu    · 2 hiểu một phần · 3 hiểu rõ
--                             cong_bang  cách xếp có công bằng?      1 chưa công bằng · 2 không chắc · 3 công bằng
--                           Học sinh chỉ đọc dòng của mình; không ai ghi thẳng (chỉ qua hàm dưới đây).
--  gui_phan_hoi(term, cau, gia_tri)   học sinh có kết quả trong lần xếp đã chọn của học kỳ đã công bố (PUBLISHED, APPEAL,
--                           MONITORING) trả lời / đổi MỘT câu. Không khi đang chế độ chỉ đọc (A6). Trả {ok, data, errors}.
--  thong_ke_phan_hoi(term)  admin của trường (và platform admin): số học sinh có kết quả, số đã trả lời, và phân bố từng câu.
--                           Dưới 5 người trả lời thì KHÔNG trả phân bố (tránh đoán ra từng em ở lớp nhỏ). Không có dòng của
--                           từng học sinh.

create table if not exists public.result_feedback (
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  hai_long      smallint check (hai_long between 1 and 3),
  hieu          smallint check (hieu between 1 and 3),
  cong_bang     smallint check (cong_bang between 1 and 3),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (term_id, membership_id)
);
create index if not exists result_feedback_ms_idx on public.result_feedback (membership_id);

alter table public.result_feedback enable row level security;
drop policy if exists result_feedback_select on public.result_feedback;
create policy result_feedback_select on public.result_feedback for select to authenticated
  using (exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
revoke all on public.result_feedback from anonymous, authenticated;
grant select on public.result_feedback to authenticated;
grant all on public.result_feedback to service_role;
select app.gan_chan_chi_doc('public.result_feedback');

-- ------------------------------------------------------------------ học sinh trả lời một câu
create or replace function public.gui_phan_hoi(p_term uuid, p_cau text, p_gia_tri integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_org uuid;
  v_phase text;
  v_ms uuid;
  v_dong public.result_feedback;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb)));
  end if;
  if p_cau is null or p_cau not in ('hai_long', 'hieu', 'cong_bang') or p_gia_tri is null or p_gia_tri not between 1 and 3 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  select t.org_id, t.phase into v_org, v_phase from public.term t where t.id = p_term;
  select k.membership_id into v_ms
    from public.allocation_run r
    join public.allocation_result k on k.run_id = r.id
    join public.membership m on m.id = k.membership_id
   where r.term_id = p_term and r.chosen_at is not null
     and m.user_id = v_uid and m.role = 'student' and m.status = 'active'
   limit 1;
  if v_org is null or v_ms is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if v_phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'phan_hoi_da_dong', 'params', '{}'::jsonb)));
  end if;
  insert into public.result_feedback as f (term_id, org_id, membership_id, hai_long, hieu, cong_bang)
  values (p_term, v_org, v_ms,
          case when p_cau = 'hai_long' then p_gia_tri end,
          case when p_cau = 'hieu' then p_gia_tri end,
          case when p_cau = 'cong_bang' then p_gia_tri end)
  on conflict (term_id, membership_id) do update
     set hai_long  = case when p_cau = 'hai_long' then p_gia_tri else f.hai_long end,
         hieu      = case when p_cau = 'hieu' then p_gia_tri else f.hieu end,
         cong_bang = case when p_cau = 'cong_bang' then p_gia_tri else f.cong_bang end,
         updated_at = now()
  returning * into v_dong;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data',
    jsonb_build_object('hai_long', v_dong.hai_long, 'hieu', v_dong.hieu, 'cong_bang', v_dong.cong_bang));
end $$;

-- ------------------------------------------------------------------ admin xem tổng hợp
create or replace function public.thong_ke_phan_hoi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_co_kq integer;
  v_tra_loi integer;
  v_pb jsonb := null;
begin
  if app.uid() is null or not exists (select 1 from public.term t where t.id = p_term) or not public.term_admin(p_term) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select count(distinct k.membership_id) into v_co_kq
    from public.allocation_run r join public.allocation_result k on k.run_id = r.id
   where r.term_id = p_term and r.chosen_at is not null;
  select count(*) into v_tra_loi from public.result_feedback f
   where f.term_id = p_term and (f.hai_long is not null or f.hieu is not null or f.cong_bang is not null);
  if v_tra_loi >= 5 then
    select jsonb_object_agg(c.cau, c.dem) into v_pb from (
      select q.cau, jsonb_build_array(
               count(*) filter (where q.v = 1), count(*) filter (where q.v = 2), count(*) filter (where q.v = 3)) as dem
        from public.result_feedback f
        cross join lateral (values ('hai_long', f.hai_long), ('hieu', f.hieu), ('cong_bang', f.cong_bang)) as q(cau, v)
       where f.term_id = p_term
       group by q.cau) c;
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data',
    jsonb_build_object('co_ket_qua', v_co_kq, 'tra_loi', v_tra_loi, 'toi_thieu', 5, 'phan_bo', v_pb));
end $$;

revoke all on function public.gui_phan_hoi(uuid, text, integer) from public, anonymous, authenticated;
revoke all on function public.thong_ke_phan_hoi(uuid) from public, anonymous, authenticated;
grant execute on function public.gui_phan_hoi(uuid, text, integer) to authenticated, service_role;
grant execute on function public.thong_ke_phan_hoi(uuid) to authenticated, service_role;
