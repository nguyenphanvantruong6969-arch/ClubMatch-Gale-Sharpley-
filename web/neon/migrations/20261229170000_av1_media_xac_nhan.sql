-- AV1 (ASVS 15.4.2): kiểm lượt làm và ghi sổ cái tệp trong MỘT giao dịch có khoá dòng lượt, để không nộp bài hay hết giờ
-- chen vào giữa. Chỉ máy chủ (service_role) gọi, sau khi đã hỏi media_upload_ok bằng token của học sinh (quyền sở hữu) và đã
-- xem tệp thật trên kho. Web gọi được cả khi migration chưa chạy (dùng đường cũ). Chạy lại được.
create or replace function public.media_xac_nhan(p_path text, p_attempt uuid, p_size bigint, p_mime text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare a public.attempt%rowtype;
begin
  select * into a from public.attempt where id = p_attempt for update;
  if not found or a.submitted_at is not null or clock_timestamp() > a.deadline_at
     or p_path !~ ('^' || a.id::text || '/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,100}$')
     or not (split_part(p_path, '/', 2) = any (a.question_order::text[])) then
    return false;
  end if;
  insert into public.media_object (path, attempt_id, size_bytes, mime) values (p_path, p_attempt, p_size, p_mime)
  on conflict (path) do nothing;
  return true;
end $$;
revoke all on function public.media_xac_nhan(text, uuid, bigint, text) from public, anonymous, authenticated;
grant execute on function public.media_xac_nhan(text, uuid, bigint, text) to service_role;
