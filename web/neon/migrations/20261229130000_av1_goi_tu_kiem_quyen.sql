-- AV1: thu quyền mặc định trên goi_tu_kiem. Bảng này chỉ đọc qua tai_goi_tu_kiem và chỉ ghi qua ghi_goi_tu_kiem, nên
-- vai anonymous và authenticated không cần quyền nào trên bảng. Chạy lại được.
revoke all on table public.goi_tu_kiem from public, anonymous, authenticated;
