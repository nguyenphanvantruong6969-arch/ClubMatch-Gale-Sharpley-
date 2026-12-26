# -*- coding: utf-8 -*-
"""AV1 (ASVS 11.4.1): migration bỏ MD5 ở muối cam kết, mật khẩu vô hiệu và thứ tự ẩn danh."""
import hashlib
import os
import re

from test_w2_rls import NEON, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TEP = os.path.join(NEON, "migrations", "20261228100000_av1_sha256.sql")
HAM = ("public.lay_hat_giong(uuid, uuid)", "app.cam_ket_hat_giong()", "app.md4_mat_khau_vo_hieu()", "public.bang_diem_thu_thach(uuid)")


def test_mat_khau_vo_hieu_dung_dang_va_khong_md5(pg):  # noqa: F811
    rc, out, err = pg.psql("select app.md4_mat_khau_vo_hieu(); select app.md4_mat_khau_vo_hieu();")
    assert rc == 0, err
    a, b = out.splitlines()
    assert re.fullmatch(r"[0-9a-f]{32}:[0-9a-f]{128}", a) and a != b


def test_khong_con_md5(pg):  # noqa: F811
    for ham in HAM:
        rc, out, err = pg.psql("select pg_get_functiondef('%s'::regprocedure);" % ham)
        assert rc == 0, err
        assert "md5(" not in out, ham


def test_hat_giong_da_ghi_khong_doi_va_hoc_ky_moi_van_khop_cam_ket(pg):  # noqa: F811
    """Chạy lại tệp migration trên học kỳ đã có hạt giống: dòng đã ghi giữ nguyên; học kỳ mở sau đó tự kiểm được."""
    mo = "update public.term set phase = 'OPEN' where id = '%s';"
    doc = ("select seed || ' ' || muoi || ' ' || cam_ket || ' ' || cam_ket_luc from public.term_lottery "
           "where term_id = '%s';" % G["TP"])
    with open(TEP, encoding="utf-8") as f:
        tep = f.read()
    moi = ("delete from public.term_lottery where term_id = '%(t)s'; update public.term set phase = 'CLOSED' "
           "where id = '%(t)s';" % {"t": G["TP"]}) + mo % G["TP"]
    rc, out, err = pg.psql("begin; " + mo % G["TP"] + doc + "\n" + tep + "\n" + doc + moi + doc + "rollback;")
    assert rc == 0, err
    truoc, sau, hk_moi = [d for d in out.splitlines() if d.strip()][-3:]
    assert truoc == sau
    seed, muoi, cam_ket = hk_moi.split()[:3]
    assert 0 <= int(seed) < 2 ** 31
    assert cam_ket == hashlib.sha256((seed + G["TP"] + muoi).encode("utf-8")).hexdigest()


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
