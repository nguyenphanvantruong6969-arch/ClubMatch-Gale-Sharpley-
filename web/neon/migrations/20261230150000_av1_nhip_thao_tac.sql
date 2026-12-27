-- AV1 (ASVS 2.4.1): mỗi người tối đa 60 lần một giờ cho mỗi việc học sinh tự tạo dòng (khiếu nại, phản hồi, khảo sát, đăng ký
-- sự kiện, bật thông báo đẩy). Trigger chặn cả ghi thẳng qua Data API; `nhip_con` để web báo câu dễ hiểu. Không tính lưu phiếu,
-- câu trả lời bài làm, điểm danh. Web chạy được khi migration chưa chạy. Chạy lại được.
create table if not exists app.dem_nhip (
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  viec    text not null,
  gio     timestamptz not null,
  so      integer not null,
  primary key (user_id, viec, gio)
);
revoke all on table app.dem_nhip from public, anonymous, authenticated;

create or replace function app.tran_nhip() returns integer language sql immutable set search_path = '' as $$ select 60 $$;

create or replace function public.nhip_con(p_viec text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select d.so < app.tran_nhip() from app.dem_nhip d
                    where d.user_id = app.uid() and d.viec = p_viec and d.gio = date_trunc('hour', now())), true)
$$;
revoke all on function public.nhip_con(text) from public, anonymous;
grant execute on function public.nhip_con(text) to authenticated, service_role;

create or replace function app.dem_va_chan_nhip() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_toi uuid := app.uid(); v_so integer;
begin
  if v_toi is null then
    return new;
  end if;
  -- Trình duyệt ghi lại đăng ký thông báo đẩy mỗi lần mở trang: ghi đè chính đăng ký đã có thì không đếm.
  if tg_table_name = 'push_subscription' then
    if exists (select 1 from public.push_subscription p where p.user_id = v_toi and p.endpoint = to_jsonb(new) ->> 'endpoint') then
      return new;
    end if;
  end if;
  delete from app.dem_nhip d where d.user_id = v_toi and d.gio < date_trunc('hour', now());
  insert into app.dem_nhip as d (user_id, viec, gio, so) values (v_toi, tg_table_name, date_trunc('hour', now()), 1)
  on conflict (user_id, viec, gio) do update set so = d.so + 1
  returning d.so into v_so;
  if v_so > app.tran_nhip() then
    raise exception 'qua_nhip' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app.dem_va_chan_nhip() from public, anonymous;

do $$
declare b text;
begin
  foreach b in array array['appeal', 'result_feedback', 'khao_sat_tuan3', 'club_event_signup', 'push_subscription'] loop
    execute format('drop trigger if exists av1_nhip on public.%I', b);
    execute format('create trigger av1_nhip before insert on public.%I for each row execute function app.dem_va_chan_nhip()', b);
  end loop;
end $$;
