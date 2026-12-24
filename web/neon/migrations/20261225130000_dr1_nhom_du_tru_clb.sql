-- DR1: noi nhom du tru voi MOT cau lac bo de bo xep cho (FA-DAA) giu cho cho thanh vien nhom.
--   * reserve_group.club_id (tuy chon): nhom chua gan CLB khong giu cho nao (nhu truoc).
--   * Chi CLB cung hoc ky, khong phai CLB Tu do. Xoa CLB chi go lien ket. Ghi van theo RLS san co (quan tri, den het
--     Xem nhu cau) va van ghi nhat ky (reserve_group_audit).
--   * app.dau_van_tay_xep: them cac cap (CLB, thanh vien) da lien ket, de doi nhom sau lan xep thu thi phai xep lai.
-- Chi them, chay lai nhieu lan an toan. Do uu tien chi lay tu viec quan tri them thanh vien, khong tu hang nguyen vong.

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'club_id_term_uq' and conrelid = 'public.club'::regclass) then
    alter table public.club add constraint club_id_term_uq unique (id, term_id);
  end if;
end $$;

alter table public.reserve_group add column if not exists club_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reserve_group_club_fk' and conrelid = 'public.reserve_group'::regclass) then
    alter table public.reserve_group add constraint reserve_group_club_fk
      foreign key (club_id, term_id) references public.club (id, term_id) on delete set null (club_id);
  end if;
end $$;
create index if not exists reserve_group_club_idx on public.reserve_group (club_id) where club_id is not null;

create or replace function public.guard_reserve_group_club() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.club_id is not null and not exists (
       select 1 from public.club c where c.id = new.club_id and c.term_id = new.term_id and c.type <> 'FREE') then
    raise exception 'reserve_group: the club must belong to the same term and must not be FREE' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.guard_reserve_group_club() from public, anonymous, authenticated;

drop trigger if exists reserve_group_clb_guard on public.reserve_group;
create trigger reserve_group_clb_guard before insert or update of club_id on public.reserve_group
  for each row execute function public.guard_reserve_group_club();

grant update (club_id) on public.reserve_group to authenticated;

-- ------------------------------------------------------------------ dau van tay (than ham C1, them mot dong cuoi)
create or replace function app.dau_van_tay_xep(p_term uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(concat_ws(E'\n',
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(d.id, d.label, d.weekday)::text as x from public.session_day d where d.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(c.id, c.day_id, c.name, c.type, c.capacity, c.room_capacity, c.min_members, c.max_groups, c.approved,
                  c.setup_answers)::text as x
       from public.club c where c.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(m.id, m.student_code, m.class_name)::text as x
       from public.membership m join public.term t on t.org_id = m.org_id
       where t.id = p_term and m.role = 'student' and m.status = 'active') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(r.id, r.membership_id)::text as x
       from public.registration r where r.term_id = p_term and r.status = 'submitted') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(p.registration_id, p.day_id, p.club_id, p.rank)::text as x
       from public.preference p join public.registration r on r.id = p.registration_id and r.status = 'submitted'
       where p.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(h.registration_id, h.club_id, h.medal, h.is_default)::text as x
       from public.medal h join public.registration r on r.id = h.registration_id and r.status = 'submitted'
       where h.term_id = p_term) k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(ch.id, ch.club_id, ch.pass_mark)::text as x
       from public.challenge ch join public.club c on c.id = ch.club_id
       where c.term_id = p_term and c.type = 'SELECTIVE') k),
    (select coalesce(string_agg(x, ';' order by x), '') from (
       select row(sc.challenge_id, sc.membership_id, sc.final_score)::text as x
       from public.score sc join public.challenge ch on ch.id = sc.challenge_id join public.club c on c.id = ch.club_id
       where c.term_id = p_term and c.type = 'SELECTIVE') k),
    -- DR1: cap (CLB, hoc sinh) cua nhom du tru DA lien ket. KHONG coalesce: chua co cap nao thi concat_ws bo qua ca dong,
    -- nen dau van tay y het truoc DR1 (lan xep da luu van cong bo duoc).
    (select string_agg(x, ';' order by x) from (
       select distinct row(g.club_id, rm.membership_id)::text as x
       from public.reserve_group g join public.reserve_member rm on rm.group_id = g.id
       where g.term_id = p_term and g.club_id is not null) k)
  ), 'UTF8')), 'hex')
$$;
revoke all on function app.dau_van_tay_xep(uuid) from public;
