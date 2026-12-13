-- C4: báo sai dữ liệu (khiếu nại) trong 3 ngày; mọi khiếu nại ở một chỗ thay vì tin nhắn rời.
--
--  appeal                    học sinh báo một lỗi dữ liệu của mình (điểm thử thách, huy chương / thứ tự nguyện vọng, phiếu ghi
--                            sai, khác) cho học kỳ đã công bố. Trạng thái: cho (mới) -> dang_xem -> chap_nhan | tu_choi (kèm trả lời).
--                            Học sinh đọc khiếu nại của mình; admin của trường (và platform admin) đọc mọi khiếu nại của
--                            học kỳ. Không ai ghi thẳng.
--  gui_khieu_nai(term, day, loai, noi_dung)
--                            học sinh có kết quả trong lần xếp đã chọn; học kỳ ở APPEAL và chưa quá 72 giờ kể từ lúc vào APPEAL
--                            (đúng mốc APPEAL>MONITORING của máy trạng thái); tối đa 3 khiếu nại / học sinh / học kỳ; không khi
--                            chỉ đọc. Ghi audit_log và báo cho admin của trường (thông báo `khieu_nai_moi`).
--  xu_ly_khieu_nai(id, trang_thai, tra_loi)
--                            admin: đổi trạng thái; chấp nhận / từ chối phải có câu trả lời. Ghi audit_log, báo học sinh
--                            (`khieu_nai_tra_loi`). Chấp nhận KHÔNG tự đổi kết quả xếp: nhà trường sửa dữ liệu rồi xử lý theo C6.
--  ds_khieu_nai(term)        admin: danh sách kèm tên, mã học sinh, tên buổi.

create table if not exists public.appeal (
  id            uuid primary key default gen_random_uuid(),
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  day_id        uuid references public.session_day (id) on delete set null,
  loai          text not null check (loai in ('diem_sai', 'huy_chuong_sai', 'phieu_sai', 'khac')),
  noi_dung      text not null check (char_length(btrim(noi_dung)) between 10 and 1000),
  trang_thai    text not null default 'cho' check (trang_thai in ('cho', 'dang_xem', 'chap_nhan', 'tu_choi')),
  tra_loi       text check (tra_loi is null or char_length(tra_loi) <= 1000),
  xu_ly_boi     uuid,
  xu_ly_luc     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists appeal_term_idx on public.appeal (term_id, created_at desc);
create index if not exists appeal_ms_idx on public.appeal (membership_id, term_id);

alter table public.appeal enable row level security;
drop policy if exists appeal_select on public.appeal;
create policy appeal_select on public.appeal for select to authenticated
  using (public.term_admin(term_id)
         or exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
revoke all on public.appeal from anonymous, authenticated;
grant select on public.appeal to authenticated;
grant all on public.appeal to service_role;
select app.gan_chan_chi_doc('public.appeal');

create or replace function app.loi_c4(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_c4(text, jsonb) from public;
grant execute on function app.loi_c4(text, jsonb) to authenticated, service_role;

-- ------------------------------------------------------------------ học sinh gửi
create or replace function public.gui_khieu_nai(p_term uuid, p_day uuid, p_loai text, p_noi_dung text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_ms uuid;
  v_het timestamptz;
  v_id uuid;
  v_nd text := btrim(coalesce(p_noi_dung, ''));
begin
  if v_uid is null then return app.loi_c4('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c4('che_do_chi_doc'); end if;
  select * into t from public.term where id = p_term;
  select k.membership_id into v_ms
    from public.allocation_run r
    join public.allocation_result k on k.run_id = r.id
    join public.membership m on m.id = k.membership_id
   where r.term_id = p_term and r.chosen_at is not null
     and m.user_id = v_uid and m.role = 'student' and m.status = 'active'
   limit 1;
  if t.id is null or v_ms is null then return app.loi_c4('khong_du_quyen'); end if;
  v_het := t.phase_changed_at + interval '72 hours';
  if t.phase <> 'APPEAL' or now() >= v_het then
    return app.loi_c4('ngoai_han_khieu_nai', jsonb_build_object('giai_doan', t.phase));
  end if;
  if p_loai is null or p_loai not in ('diem_sai', 'huy_chuong_sai', 'phieu_sai', 'khac')
     or char_length(v_nd) not between 10 and 1000
     or (p_day is not null and not exists (select 1 from public.session_day d where d.id = p_day and d.term_id = p_term)) then
    return app.loi_c4('du_lieu_sai');
  end if;
  if (select count(*) from public.appeal a where a.term_id = p_term and a.membership_id = v_ms) >= 3 then
    return app.loi_c4('qua_nhieu_khieu_nai', jsonb_build_object('toi_da', 3));
  end if;
  insert into public.appeal (term_id, org_id, membership_id, day_id, loai, noi_dung)
  values (p_term, t.org_id, v_ms, p_day, p_loai, v_nd)
  returning id into v_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'khieu_nai_gui', 'appeal', v_id, jsonb_build_object('term_id', p_term, 'loai', p_loai));
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct m.user_id, t.org_id, 'khieu_nai_moi', jsonb_build_object('term_id', p_term, 'term_name', t.name, 'appeal_id', v_id)
    from public.membership m
   where m.org_id = t.org_id and m.role = 'school_admin' and m.status = 'active' and m.user_id is not null;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id, 'het_han', v_het));
end $$;

-- ------------------------------------------------------------------ admin xử lý
create or replace function public.xu_ly_khieu_nai(p_id uuid, p_trang_thai text, p_tra_loi text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  a public.appeal;
  v_phase text;
  v_tl text := nullif(btrim(coalesce(p_tra_loi, '')), '');
  v_user uuid;
begin
  if v_uid is null then return app.loi_c4('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_c4('che_do_chi_doc'); end if;
  select * into a from public.appeal where id = p_id for update;
  if a.id is null or not public.term_admin(a.term_id) then return app.loi_c4('khong_du_quyen'); end if;
  select phase into v_phase from public.term where id = a.term_id;
  if v_phase = 'ARCHIVED' then return app.loi_c4('khieu_nai_da_luu_tru'); end if;
  if p_trang_thai is null or p_trang_thai not in ('dang_xem', 'chap_nhan', 'tu_choi')
     or (p_trang_thai in ('chap_nhan', 'tu_choi') and char_length(coalesce(v_tl, '')) < 5)
     or char_length(coalesce(v_tl, '')) > 1000 then
    return app.loi_c4('du_lieu_sai');
  end if;
  update public.appeal
     set trang_thai = p_trang_thai, tra_loi = coalesce(v_tl, tra_loi), xu_ly_boi = v_uid, xu_ly_luc = now()
   where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (a.org_id, v_uid, 'khieu_nai_xu_ly', 'appeal', a.id,
          jsonb_build_object('trang_thai', a.trang_thai), jsonb_build_object('trang_thai', p_trang_thai));
  if p_trang_thai in ('chap_nhan', 'tu_choi') then
    select m.user_id into v_user from public.membership m where m.id = a.membership_id;
    if v_user is not null then
      insert into public.notification (user_id, org_id, kind, payload)
      select v_user, a.org_id, 'khieu_nai_tra_loi',
             jsonb_build_object('term_id', a.term_id, 'term_name', t.name, 'appeal_id', a.id, 'trang_thai', p_trang_thai)
        from public.term t where t.id = a.term_id;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', a.id, 'trang_thai', p_trang_thai));
end $$;

-- ------------------------------------------------------------------ admin xem danh sách
create or replace function public.ds_khieu_nai(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null or not exists (select 1 from public.term t where t.id = p_term) or not public.term_admin(p_term) then
    return app.loi_c4('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', a.id, 'loai', a.loai, 'noi_dung', a.noi_dung, 'trang_thai', a.trang_thai, 'tra_loi', a.tra_loi,
             'created_at', a.created_at, 'xu_ly_luc', a.xu_ly_luc, 'buoi', d.label,
             'ma_hs', m.student_code, 'ten', coalesce(nullif(btrim(p.full_name), ''), ''))
             order by (a.trang_thai in ('chap_nhan', 'tu_choi')), a.created_at)
      from public.appeal a
      join public.membership m on m.id = a.membership_id
      left join public.profile p on p.user_id = m.user_id
      left join public.session_day d on d.id = a.day_id
     where a.term_id = p_term), '[]'::jsonb));
end $$;

revoke all on function public.gui_khieu_nai(uuid, uuid, text, text) from public, anonymous, authenticated;
revoke all on function public.xu_ly_khieu_nai(uuid, text, text) from public, anonymous, authenticated;
revoke all on function public.ds_khieu_nai(uuid) from public, anonymous, authenticated;
grant execute on function public.gui_khieu_nai(uuid, uuid, text, text) to authenticated, service_role;
grant execute on function public.xu_ly_khieu_nai(uuid, text, text) to authenticated, service_role;
grant execute on function public.ds_khieu_nai(uuid) to authenticated, service_role;
