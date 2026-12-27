"""AV1 (ASVS 16.2.5): audit_log không chứa mã, bản băm mã, mật khẩu, token hay đáp án."""

from test_w2_rls import pg  # noqa: F401

# Cột bí mật được trigger bỏ đi trước khi ghi; thêm vào đây thì phải bỏ trong trigger của bảng đó.
DA_BO = {"invite.code", "ma_dang_nhap.ma_bam"}


def test_bang_duoc_ghi_nhat_ky_khong_co_cot_bi_mat_chua_bo(pg):  # noqa: F811
    rc, out, err = pg.psql(
        "select c.relname || '.' || a.attname from pg_trigger t join pg_proc p on p.oid = t.tgfoid "
        "join pg_class c on c.oid = t.tgrelid join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped "
        "where not t.tgisinternal and p.prosrc ilike '%insert into public.audit_log%' "
        "and a.attname ~ '(^|_)(code|password|token|secret|ma_bam|answer_key|muoi|p256dh|auth)($|_)' "
        "and a.attname not in ('student_code') order by 1;")
    assert rc == 0, err
    assert set(out.split()) - DA_BO == set(), out


def test_ma_moi_khong_vao_nhat_ky(pg):  # noqa: F811
    rc, out, err = pg.psql("select count(*) filter (where entity = 'invite'), "
                           "count(*) filter (where coalesce(before::text, '') || coalesce(after::text, '') ~ 'AAAAAAAAAA|BBBBBBBBBB') "
                           "from public.audit_log;")
    assert rc == 0, err
    so_invite, lo = out.split("|")
    assert int(so_invite) >= 2 and lo == "0"
