-- UX2: bảng kết quả DỰNG SẴN lúc công bố, để trang "Kết quả của em" đọc bằng MỘT truy vấn (trước: học kỳ, kết quả, buổi, CLB).
--
--  * public.ket_qua_cong_bo: mỗi học sinh x buổi một dòng, chép từ lần xếp ĐÃ CHỌN (allocation_result) lúc học kỳ sang PUBLISHED,
--    kèm tên học kỳ, nhãn buổi, và bản đồ {club_id: {name, type}} các CLB của buổi đó (cho câu lý do, danh sách chờ, vòng 2).
--  * Chỉ ghi bằng trigger lúc công bố (và một lần cho học kỳ đã công bố trước migration); không ai ghi trực tiếp. Lần xếp đã chọn
--    không đổi được sau công bố (C1), nên bảng không lệch với allocation_result. Đổi chỗ sau công bố (danh sách chờ, vòng 2) vẫn đọc
--    từ placement_change như trước.
--  * RLS: CHỈ học sinh đọc dòng của chính mình (quản trị đọc allocation_result như trước). Nhờ vậy trang chỉ cần lọc theo trường:
--    một quản trị cũng là học sinh vẫn chỉ thấy dòng của mình. Bảng mới gắn trigger chỉ đọc (A6).

create table if not exists public.ket_qua_cong_bo (
  term_id       uuid not null references public.term (id) on delete cascade,
  org_id        uuid not null references public.organization (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  day_id        uuid not null references public.session_day (id) on delete cascade,
  run_id        uuid not null references public.allocation_run (id) on delete cascade,
  term_name     text not null,
  term_created_at timestamptz not null,  -- trang chọn học kỳ mới nhất theo cột này (như trước: term.created_at)
  day_label     text not null,
  club_id       uuid,
  rank          integer,
  lottery_no    integer,
  reason        text not null default '',
  lines         jsonb not null default '[]'::jsonb,
  clb           jsonb not null default '{}'::jsonb,
  published_at  timestamptz not null default now(),
  primary key (term_id, membership_id, day_id)
);
create index if not exists ket_qua_cong_bo_ms_idx on public.ket_qua_cong_bo (membership_id, term_created_at desc);
create index if not exists ket_qua_cong_bo_org_idx on public.ket_qua_cong_bo (org_id, term_created_at desc);

alter table public.ket_qua_cong_bo enable row level security;
drop policy if exists ket_qua_cong_bo_select on public.ket_qua_cong_bo;
create policy ket_qua_cong_bo_select on public.ket_qua_cong_bo for select to authenticated
  using (membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));
revoke all on public.ket_qua_cong_bo from anonymous, authenticated;
grant select on public.ket_qua_cong_bo to authenticated;
grant all on public.ket_qua_cong_bo to service_role;
select app.gan_chan_chi_doc('public.ket_qua_cong_bo');

create or replace function app.dung_ket_qua_cong_bo(p_term uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  insert into public.ket_qua_cong_bo (term_id, org_id, membership_id, day_id, run_id, term_name, term_created_at, day_label, club_id, rank,
                                      lottery_no, reason, lines, clb)
  select r.term_id, t.org_id, r.membership_id, r.day_id, r.run_id, t.name, t.created_at, sd.label, r.club_id, r.rank, r.lottery_no,
         r.reason, r.lines,
         coalesce((select jsonb_object_agg(c.id, jsonb_build_object('name', c.name, 'type', c.type))
                   from public.club c where c.term_id = r.term_id and c.day_id = r.day_id), '{}'::jsonb)
  from public.allocation_result r
  join public.allocation_run run on run.id = r.run_id and run.chosen_at is not null
  join public.term t on t.id = r.term_id
  join public.session_day sd on sd.id = r.day_id
  where r.term_id = p_term and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED')
  on conflict (term_id, membership_id, day_id) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function app.dung_ket_qua_cong_bo(uuid) from public, anonymous, authenticated;

create or replace function app.ket_qua_cong_bo_khi_cong_bo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.phase = 'PUBLISHED' and old.phase is distinct from 'PUBLISHED' then
    perform app.dung_ket_qua_cong_bo(new.id);
  end if;
  return null;
end $$;
revoke all on function app.ket_qua_cong_bo_khi_cong_bo() from public, anonymous;

drop trigger if exists term_ket_qua_cong_bo on public.term;
create trigger term_ket_qua_cong_bo after update of phase on public.term
  for each row execute function app.ket_qua_cong_bo_khi_cong_bo();

-- Học kỳ đã công bố trước migration: dựng một lần (không đụng dòng nào đã có).
select app.dung_ket_qua_cong_bo(t.id) from public.term t
 where t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED');
