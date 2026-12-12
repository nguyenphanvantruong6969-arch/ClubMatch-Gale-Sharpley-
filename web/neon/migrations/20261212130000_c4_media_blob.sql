-- C4: tep MEDIA chuyen tu kho Supabase (storage.objects) sang Vercel Blob (kho rieng tu).
--   * Bang public.media_object: so cai cua tep da tai len. Chi may chu ghi (vai service_role), SAU KHI da xem tep that tren
--     Vercel Blob (head): dung luong va MIME trong bang la so do kho bao, khong phai so trinh duyet khai.
--   * media_kiem_tra doc bang nay thay cho storage.objects. Khong co dong thi tu choi (dong cua nhu truoc).
--   * Quyen tai len / doc tep van do media_upload_ok / media_read_ok quyet (may chu goi bang token cua chinh nguoi dung).
-- Chay lai an toan.

create table if not exists public.media_object (
  path       text primary key,
  attempt_id uuid not null references public.attempt (id) on delete cascade,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 31457280),
  mime       text not null check (mime in ('video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png',
                                           'image/webp', 'image/heic', 'image/heif')),
  created_at timestamptz not null default now(),
  constraint media_object_path_dung check (path ~ ('^' || attempt_id::text || '/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,100}$'))
);
create index if not exists media_object_attempt_idx on public.media_object (attempt_id);

alter table public.media_object enable row level security;
-- Khong co policy nao: vai API (Data API) khong doc, khong ghi duoc. Chi service_role (bo qua RLS) va ham security definer.
revoke all on table public.media_object from public, anonymous, authenticated;
grant select, insert on table public.media_object to service_role;

-- ------------------------------------------------------------------ MEDIA: kiem tra tep da tai len (tra {ok, code, params, response})
create or replace function public.media_kiem_tra(p_attempt uuid, p_question uuid, p_response jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  path_  text;
  media_ text;
  dur    numeric;
  size_  bigint;
  mime   text;
begin
  if jsonb_typeof(p_response) is distinct from 'object' or jsonb_typeof(p_response -> 'path') is distinct from 'string' then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  path_ := p_response ->> 'path';
  media_ := p_response ->> 'media';
  if path_ !~ ('^' || p_attempt::text || '/' || p_question::text || '/[A-Za-z0-9._-]{1,100}$') or media_ not in ('video', 'photo') then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  if media_ = 'video' then
    if jsonb_typeof(p_response -> 'duration_s') is distinct from 'number' or (p_response ->> 'duration_s')::numeric <= 0 then
      return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
    end if;
    dur := (p_response ->> 'duration_s')::numeric;
    if dur > 30 then
      return jsonb_build_object('ok', false, 'code', 'media_qua_dai', 'params', jsonb_build_object('toi_da_giay', 30));
    end if;
  end if;
  select m.size_bytes, m.mime into size_, mime from public.media_object m where m.path = path_ and m.attempt_id = p_attempt;
  if size_ is null or mime is null or (media_ = 'video') <> (mime like 'video/%') then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  if size_ > 31457280 then
    return jsonb_build_object('ok', false, 'code', 'media_qua_lon', 'params', jsonb_build_object('toi_da_mb', 30));
  end if;
  return jsonb_build_object('ok', true, 'response', jsonb_strip_nulls(jsonb_build_object(
    'path', path_, 'media', media_, 'duration_s', dur, 'size_bytes', size_)));
end $$;
