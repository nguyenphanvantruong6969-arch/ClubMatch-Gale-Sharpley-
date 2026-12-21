-- NF1: nhà trường đổi chỗ một em bằng tay (sau công bố), bắt buộc ghi lý do, có thể gắn với một đơn báo sai (C4).
--
-- Trước: đơn C4 được "chấp nhận" nhưng không có cách nào đổi chỗ của em đó; xếp lại bị chặn sau công bố.
-- Sau:
--   placement_change.ly_do thêm giá trị 'admin_doi' (giữ mọi giá trị cũ, kể cả 'co_hoi_2' của T1-5 để thứ tự migration
--     nào cũng được; chạy lại migration này là an toàn).
--   manual_move  mỗi lần đổi tay: lý do admin viết, đơn C4 gắn kèm, người đổi, có vượt sức chứa không. Chỉ admin trường và PA
--     đọc (lý do có thể nhạy cảm, nên học sinh và phụ huynh không thấy); không ai ghi thẳng.
--   public.doi_cho_tay(term, ms, day, club | null, ly_do, appeal | null, vuot_suc_chua)  admin trường / PA:
--     đặt em vào CLB khác cùng buổi (hoặc bỏ chỗ khi club null). Hết chỗ thì từ chối, trừ khi admin đánh dấu vượt sức chứa
--     (ghi vào audit). Huỷ lời mời đang mở của em ở buổi đó, mời người kế tiếp vào chỗ cũ, báo em (không kèm lý do).
--   public.doi_cho_tay_du_lieu(term)  admin: học sinh có kết quả (chỗ hiện tại mỗi buổi), CLB (còn chỗ), đơn C4, các lần đổi tay.
-- Chỉ trong PUBLISHED, APPEAL, MONITORING; không khi chỉ đọc. Thứ tự khoá chung: membership -> CLB (theo id) -> seat_offer.

create table if not exists public.manual_move (
  placement_change_id bigint primary key references public.placement_change (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  ly_do         text not null check (char_length(ly_do) between 10 and 500),
  appeal_id     uuid references public.appeal (id) on delete set null,
  actor_id      uuid,
  vuot_suc_chua boolean not null default false,
  at            timestamptz not null default clock_timestamp()
);
create index if not exists manual_move_term_idx on public.manual_move (term_id, at desc);
alter table public.manual_move enable row level security;
drop policy if exists manual_move_select on public.manual_move;
create policy manual_move_select on public.manual_move for select to authenticated using (public.term_admin(term_id));
revoke all on public.manual_move from anonymous, authenticated;
grant select on public.manual_move to authenticated;
grant all on public.manual_move to service_role;
select app.gan_chan_chi_doc('public.manual_move');

alter table public.placement_change drop constraint if exists placement_change_ly_do_check;
alter table public.placement_change add constraint placement_change_ly_do_check
  check (ly_do in ('nhan_loi_moi', 'tra_cho', 'vang', 'vong_2', 'co_hoi_2', 'admin_doi'));

create or replace function app.loi_nf1(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_nf1(text, jsonb) from public;
grant execute on function app.loi_nf1(text, jsonb) to authenticated, service_role;

-- ------------------------------------------------------------------ đổi chỗ bằng tay
create or replace function public.doi_cho_tay(p_term uuid, p_ms uuid, p_day uuid, p_club uuid, p_ly_do text,
                                              p_appeal uuid default null, p_vuot_suc_chua boolean default false)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  c public.club;
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
  v_cu uuid;
  v_hang integer;
  v_giu integer;
  v_vuot boolean := false;
  v_huy uuid[];
  v_clb uuid;
  v_pc bigint;
begin
  if v_uid is null then return app.loi_nf1('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_nf1('che_do_chi_doc'); end if;
  select * into t from public.term where id = p_term;
  if t.id is null or not public.term_admin(p_term) then return app.loi_nf1('khong_du_quyen'); end if;
  if char_length(v_ly_do) not between 10 and 500 then return app.loi_nf1('ly_do_ngan', jsonb_build_object('min', 10, 'max', 500)); end if;
  if not exists (select 1 from public.session_day d where d.id = p_day and d.term_id = p_term) then return app.loi_nf1('du_lieu_sai'); end if;
  if p_club is not null then
    select * into c from public.club where id = p_club;
    if c.id is null or c.term_id <> p_term or c.day_id is distinct from p_day then return app.loi_nf1('clb_khac_buoi'); end if;
  end if;
  if p_appeal is not null and not exists (
       select 1 from public.appeal a where a.id = p_appeal and a.term_id = p_term and a.membership_id = p_ms
         and (a.day_id is null or a.day_id = p_day) and a.trang_thai in ('dang_xem', 'chap_nhan')) then
    return app.loi_nf1('don_khong_khop');
  end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_nf1('sai_giai_doan_cho'); end if;

  perform app.het_han_loi_moi(t.id);                          -- dọn TRƯỚC, khi chưa giữ khoá nào (như K1)
  perform 1 from public.membership m where m.id = p_ms for no key update;
  select * into t from public.term where id = p_term;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_nf1('sai_giai_doan_cho'); end if;
  if not exists (select 1 from public.membership m where m.id = p_ms and m.org_id = t.org_id
                   and m.role = 'student' and m.status = 'active') then
    return app.loi_nf1('hs_khong_hop_le');
  end if;
  select h.club_id into v_cu from app.cho_hien_tai(p_term) h where h.membership_id = p_ms and h.day_id = p_day;
  if not found then return app.loi_nf1('khong_co_ket_qua'); end if;
  if v_cu is not distinct from p_club then return app.loi_nf1('da_o_clb_nay'); end if;

  select array_agg(o.club_id order by o.club_id) into v_huy
    from public.seat_offer o where o.membership_id = p_ms and o.day_id = p_day and o.trang_thai = 'cho';
  perform app.khoa_clb_cho(t.id, p_ms, p_day,
                           array_remove(array[v_cu, p_club], null) || coalesce(v_huy, '{}'::uuid[]));

  if p_club is not null then
    select * into c from public.club where id = p_club;
    if c.capacity is not null and c.type <> 'FREE' then
      select count(*) into v_giu from app.cho_hien_tai(p_term) h where h.club_id = p_club;
      v_giu := v_giu + (select count(*) from public.seat_offer o where o.club_id = p_club and o.trang_thai = 'cho'
                                                               and o.membership_id <> p_ms);
      if v_giu >= c.capacity then
        if not coalesce(p_vuot_suc_chua, false) then
          return app.loi_nf1('het_cho', jsonb_build_object('suc_chua', c.capacity, 'dang_giu', v_giu));
        end if;
        v_vuot := true;
      end if;
    end if;
    select min(nullif(l ->> 'rank', '')::integer) into v_hang
      from public.allocation_run r
      join public.allocation_result k on k.run_id = r.id
      cross join lateral jsonb_array_elements(k.lines) l
     where r.term_id = p_term and r.chosen_at is not null and k.membership_id = p_ms and k.day_id = p_day
       and l ->> 'club_id' = p_club::text;
  end if;

  update public.seat_offer set trang_thai = 'huy', tra_loi_luc = clock_timestamp()
   where membership_id = p_ms and day_id = p_day and trang_thai = 'cho';
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  values (p_term, p_ms, p_day, p_club, v_hang, 'admin_doi') returning id into v_pc;
  insert into public.manual_move (placement_change_id, term_id, org_id, ly_do, appeal_id, actor_id, vuot_suc_chua)
  values (v_pc, p_term, t.org_id, v_ly_do, p_appeal, v_uid, v_vuot);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, v_uid, 'doi_cho_tay', 'membership', p_ms,
          jsonb_build_object('term_id', p_term, 'day_id', p_day, 'club_id', v_cu),
          jsonb_build_object('club_id', p_club, 'ly_do', v_ly_do, 'appeal_id', p_appeal, 'vuot_suc_chua', v_vuot,
                             'loi_moi_huy', coalesce(to_jsonb(v_huy), '[]'::jsonb)));
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, t.org_id, 'doi_cho_tay',
         jsonb_build_object('term_id', t.id, 'term_name', t.name,
                            'club_name', (select x.name from public.club x where x.id = p_club),
                            'day_label', (select d.label from public.session_day d where d.id = p_day))
    from public.membership m where m.id = p_ms and m.user_id is not null;

  if v_cu is not null then perform app.moi_cho_trong(v_cu); end if;
  foreach v_clb in array coalesce(v_huy, '{}'::uuid[]) loop
    perform app.moi_cho_trong(v_clb);
  end loop;
  perform app.moi_lai_cho_ngay(p_term, p_ms, p_day);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
                            'data', jsonb_build_object('club_cu', v_cu, 'club_moi', p_club, 'vuot_suc_chua', v_vuot));
end $$;
revoke all on function public.doi_cho_tay(uuid, uuid, uuid, uuid, text, uuid, boolean) from public, anonymous, authenticated;
grant execute on function public.doi_cho_tay(uuid, uuid, uuid, uuid, text, uuid, boolean) to authenticated, service_role;

-- ------------------------------------------------------------------ dữ liệu cho trang đổi chỗ
create or replace function public.doi_cho_tay_du_lieu(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null or not public.term_admin(p_term) then return app.loi_nf1('khong_du_quyen'); end if;
  if not exists (select 1 from public.allocation_run r where r.term_id = p_term and r.chosen_at is not null) then
    return app.loi_nf1('chua_chon_lan_xep');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    with hs as (
      select h.membership_id, h.day_id, h.club_id,
             coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), '') as ten,
             coalesce(m.student_code, '') as ma, coalesce(m.class_name, '') as lop
        from app.cho_hien_tai(p_term) h
        join public.membership m on m.id = h.membership_id and m.role = 'student' and m.status = 'active'
        left join public.profile p on p.user_id = m.user_id
        left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
    )
    select jsonb_build_object(
      'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
      'buoi', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label) order by d.weekday nulls last, d.label)
                          from public.session_day d where d.term_id = p_term), '[]'::jsonb),
      'clb', coalesce((select jsonb_agg(jsonb_build_object(
                         'id', c.id, 'name', c.name, 'day_id', c.day_id, 'type', c.type, 'capacity', c.capacity,
                         'dang_giu', (select count(*) from app.cho_hien_tai(p_term) x where x.club_id = c.id),
                         'moi_mo', (select count(*) from public.seat_offer o where o.club_id = c.id and o.trang_thai = 'cho'))
                         order by c.name) from public.club c where c.term_id = p_term), '[]'::jsonb),
      'hoc_sinh', coalesce((select jsonb_agg(jsonb_build_object('membership_id', x.membership_id, 'ten', x.ten, 'ma', x.ma, 'lop', x.lop,
                                                                'cho', x.cho) order by x.lop, x.ten, x.ma)
                              from (select membership_id, ten, ma, lop,
                                           jsonb_object_agg(day_id, club_id) as cho
                                      from hs group by membership_id, ten, ma, lop) x), '[]'::jsonb),
      'don', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'membership_id', a.membership_id, 'day_id', a.day_id,
                                                           'loai', a.loai, 'trang_thai', a.trang_thai, 'created_at', a.created_at)
                                        order by a.created_at desc)
                         from public.appeal a where a.term_id = p_term and a.trang_thai in ('dang_xem', 'chap_nhan')), '[]'::jsonb),
      'da_doi', coalesce((select jsonb_agg(jsonb_build_object('id', pc.id, 'membership_id', pc.membership_id, 'day_id', pc.day_id,
                                                              'club_id', pc.club_id, 'ly_do', mm.ly_do, 'appeal_id', mm.appeal_id,
                                                              'vuot_suc_chua', mm.vuot_suc_chua, 'at', pc.at) order by pc.id desc)
                            from public.placement_change pc join public.manual_move mm on mm.placement_change_id = pc.id
                           where pc.term_id = p_term), '[]'::jsonb))));
end $$;
revoke all on function public.doi_cho_tay_du_lieu(uuid) from public, anonymous, authenticated;
grant execute on function public.doi_cho_tay_du_lieu(uuid) to authenticated, service_role;
