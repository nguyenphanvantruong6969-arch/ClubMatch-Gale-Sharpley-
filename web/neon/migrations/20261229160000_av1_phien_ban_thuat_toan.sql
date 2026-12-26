-- AV1 (ASVS 11.2.2): ghi phiên bản thuật toán cạnh mã băm của chuỗi nhật ký và của cam kết hạt giống, để sau này đổi
-- thuật toán thì dòng cũ vẫn kiểm được bằng cách cũ. Mặc định là cách đang dùng; không đổi mã băm, hàm kiểm hay dữ liệu cũ.
-- Chạy lại được.
alter table public.audit_log add column if not exists bam_thuat_toan text not null default 'sha256-v1';
alter table public.term_lottery add column if not exists cam_ket_thuat_toan text not null default 'sha256-v1';

alter table public.audit_log drop constraint if exists audit_log_bam_thuat_toan_check;
alter table public.audit_log add constraint audit_log_bam_thuat_toan_check check (bam_thuat_toan in ('sha256-v1'));
alter table public.term_lottery drop constraint if exists term_lottery_cam_ket_thuat_toan_check;
alter table public.term_lottery add constraint term_lottery_cam_ket_thuat_toan_check check (cam_ket_thuat_toan in ('sha256-v1'));
