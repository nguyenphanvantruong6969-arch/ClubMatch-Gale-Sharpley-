-- C2: học sinh xem kết quả câu lạc bộ của mình (trang /s/[org]/ket-qua đọc `allocation_result` qua RLS của C1).
--
-- Migration này chỉ thêm thông báo trong ứng dụng khi kết quả được công bố:
--  Trigger công bố    term chuyển sang PUBLISHED (từ giai đoạn khác) -> mỗi học sinh có dòng trong lần xếp đã chọn nhận MỘT
--                     thông báo `ket_qua_cong_bo` (chống trùng theo người + học kỳ, kể cả khi trạng thái bị đổi đi rồi đổi lại).
--                     Chỉ trong ứng dụng; không gửi email (hàng đợi thư của B2 chỉ lấy nhắc hạn).
-- Không bảng mới, không đổi quyền đọc: học sinh vẫn chỉ đọc dòng của chính mình, của lần đã chọn, từ PUBLISHED trở đi.

create or replace function app.bao_ket_qua_cong_bo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.phase <> 'PUBLISHED' or old.phase = 'PUBLISHED' then
    return null;
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select distinct m.user_id, new.org_id, 'ket_qua_cong_bo',
         jsonb_build_object('term_id', new.id, 'term_name', new.name)
    from public.allocation_run r
    join public.allocation_result k on k.run_id = r.id
    join public.membership m on m.id = k.membership_id
   where r.term_id = new.id and r.chosen_at is not null
     and m.role = 'student' and m.status = 'active' and m.user_id is not null
     and not exists (select 1 from public.notification n
                      where n.user_id = m.user_id and n.kind = 'ket_qua_cong_bo'
                        and n.payload ->> 'term_id' = new.id::text);
  return null;
end $$;
revoke all on function app.bao_ket_qua_cong_bo() from public;

drop trigger if exists term_bao_ket_qua on public.term;
create trigger term_bao_ket_qua after update of phase on public.term
  for each row execute function app.bao_ket_qua_cong_bo();
