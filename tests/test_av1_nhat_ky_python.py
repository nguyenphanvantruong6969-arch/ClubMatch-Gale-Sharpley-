"""AV1 (ASVS 16.2.4, 16.3.4): hàm Python của web ghi một dòng JSON, chỉ tên lỗi."""

import json
import os
import sys
import urllib.error

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(GOC, "web", "api", "so_nhap"))
import xuat  # noqa: E402

UID = "00000000-0000-0000-0000-000000000001"


def test_khong_hoi_duoc_data_api_thi_ghi_va_khong_lo_thong_diep(monkeypatch, capsys):
    monkeypatch.setattr(xuat, "dich_xac_thuc", lambda env: "https://example.invalid/rpc")

    def mo(req, timeout):
        raise urllib.error.URLError("bi mat ten hoc sinh")

    assert xuat.xac_thuc_admin(UID, "Bearer aaaa.bbbb.cccc", mo) == (503, "khong_xac_thuc_duoc")
    dong = capsys.readouterr().err.strip()
    o = json.loads(dong)
    assert (o["loai"], o["noi"], o["ten"]) == ("loi_kiem_soat", "/api/so_nhap/xuat", "URLError") and o["luc"].endswith("Z")
    assert "hoc sinh" not in dong


def test_ham_python_ghi_lan_tu_choi_va_du_lieu_sai(capsys):
    """AV2 (ASVS 16.3.2, 16.3.3): cùng dạng dòng với phần Next, chỉ mã lỗi, không tham số."""
    xuat.ghi_tu_choi("/api/phan_bo/chay", 403, xuat._loi("khong_du_quyen"))
    xuat.ghi_tu_choi("/api/phan_bo/chay", 400, xuat._loi("dk_khong_xuat_duoc", detail="Nguyen Van A"))
    xuat.ghi_tu_choi("/api/phan_bo/chay", 200, {"ok": True, "errors": []})
    xuat.ghi_tu_choi("/api/phan_bo/chay", 503, xuat._loi("chua_cau_hinh"))
    err = capsys.readouterr().err
    assert "Nguyen" not in err
    ds = [json.loads(x) for x in err.splitlines()]
    assert [(o["loai"], o["su_kien"], o["ket_qua"], o["ly_do"], o["duong"]) for o in ds] == [
        ("bao_mat", "phan_quyen", "tu_choi", "khong_du_quyen", "/api/phan_bo/chay"),
        ("bao_mat", "dau_vao_sai", "tu_choi", "dk_khong_xuat_duoc", "/api/phan_bo/chay")]


def test_moi_ham_python_dat_duong_va_ghi_khi_tra_loi():
    for tep, duong in (("so_nhap/xuat.py", "/api/so_nhap/xuat"), ("phan_bo/chay.py", "/api/phan_bo/chay"),
                       ("phan_bo/goi_y_chi_tieu.py", "/api/phan_bo/goi_y_chi_tieu")):
        with open(os.path.join(GOC, "web", "api", tep), encoding="utf-8") as f:
            s = f.read()
        assert f'DUONG = "{duong}"' in s, tep
        assert "ghi_tu_choi(self.DUONG" in s or "_tra = chay.handler._tra" in s, tep
