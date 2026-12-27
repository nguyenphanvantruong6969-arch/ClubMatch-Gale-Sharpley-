"""AV1 (ASVS 11.2.2): mã băm lưu kèm phiên bản thuật toán; dòng ghi trước khi có cột vẫn kiểm được."""
from pathlib import Path

from test_w2_rls import ORG1, pg  # noqa: F401

MIG = Path(__file__).resolve().parents[1] / "web/neon/migrations/20261229160000_av1_phien_ban_thuat_toan.sql"
THEM = ("insert into public.audit_log (org_id, action, entity, after) values ('%s', 'av1_thu', 'term', "
        "jsonb_build_object('n', %%d));" % ORG1)


def test_dong_cu_van_kiem_duoc_sau_khi_them_cot(pg):  # noqa: F811
    # Dựng lại trạng thái trước migration: bỏ cột, ghi hai dòng, rồi chạy migration và ghi thêm một dòng.
    sql = ("begin; alter table public.audit_log drop column bam_thuat_toan; "
           "alter table public.term_lottery drop column cam_ket_thuat_toan; " + THEM % 1 + THEM % 2
           + MIG.read_text(encoding="utf-8") + THEM % 3
           + "select app.kiem_chuoi('%s') ->> 'hop_le'; "
             "select count(*) filter (where bam_thuat_toan = 'sha256-v1') = count(*) and count(*) >= 3 "
             "from public.audit_log where org_id = '%s'; rollback;" % (ORG1, ORG1))
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    assert out.split()[-2:] == ["true", "t"], out


def test_khong_nhan_phien_ban_la(pg):  # noqa: F811
    for sql in ("insert into public.audit_log (org_id, action, entity, bam_thuat_toan) values ('%s', 'x', 'y', 'md5');" % ORG1,
                "insert into public.term_lottery (term_id, org_id, seed, cam_ket_thuat_toan) "
                "values (gen_random_uuid(), '%s', 1, 'md5');" % ORG1):
        rc, _, err = pg.psql("begin; %s rollback;" % sql)
        assert rc != 0 and "thuat_toan_check" in err, err
