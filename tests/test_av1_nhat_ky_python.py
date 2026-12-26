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
