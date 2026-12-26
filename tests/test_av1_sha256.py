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


def test_ham_python_co_bo_bat_loi_cuoi():
    """AV1 (ASVS 16.5.4): lỗi bất ngờ trong hàm xếp / xuất trả lỗi chung, không lộ chi tiết."""
    import importlib.util
    import io
    import json
    import os

    goc = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web", "api")
    for ten, tep in (("av1_xuat", "so_nhap/xuat.py"), ("av1_chay", "phan_bo/chay.py"), ("av1_goi_y", "phan_bo/goi_y_chi_tieu.py")):
        spec = importlib.util.spec_from_file_location(ten, os.path.join(goc, tep))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        h = mod.handler.__new__(mod.handler)
        ra = []
        h._tra = lambda ma, kq: ra.append((ma, kq))
        h.headers = {"Content-Length": "x-hong"}
        h.rfile = io.BytesIO(b"")

        def hong():
            raise RuntimeError("bi mat")

        h._xu_ly = hong
        h.do_POST()
        assert ra[0][0] == 500, tep
        assert "bi mat" not in json.dumps(ra[0][1]), tep
