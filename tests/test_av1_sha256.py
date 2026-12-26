# -*- coding: utf-8 -*-
"""AV1 (ASVS 11.4.1): migration bỏ MD5 ở muối cam kết, mật khẩu vô hiệu và thứ tự ẩn danh."""
import re

from test_w2_rls import pg  # noqa: F401

HAM = ("app.cam_ket_hat_giong()", "app.md4_mat_khau_vo_hieu()", "public.bang_diem_thu_thach(uuid)")


def test_mat_khau_vo_hieu_dung_dang_va_khong_md5(pg):  # noqa: F811
    rc, out, err = pg.psql("select app.md4_mat_khau_vo_hieu(); select app.md4_mat_khau_vo_hieu();")
    assert rc == 0, err
    a, b = out.splitlines()
    assert re.fullmatch(r"[0-9a-f]{32}:[0-9a-f]{128}", a) and a != b


def test_con_md5_chi_o_bieu_thuc_sinh_hat_giong(pg):  # noqa: F811
    for ham in HAM:
        rc, out, err = pg.psql("select pg_get_functiondef('%s'::regprocedure);" % ham)
        assert rc == 0, err
        con = out.replace("substr(md5(gen_random_uuid()::text), 1, 8)", "")
        assert "md5(" not in con, ham
