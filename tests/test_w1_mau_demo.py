# -*- coding: utf-8 -*-
"""W1 (web): ba tình huống của trang /demo phải LUÔN là đầu ra của động cơ kiosk (không trôi lệch).

Sinh lại bằng web/scripts/tao_mau_demo.py (động cơ thật) rồi so từng byte với web/tests/fixtures/demo_*.json,
là tệp mà vitest dùng để kiểm bản mini TypeScript.
"""
import importlib.util
import os

import pytest

GOC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir))
spec = importlib.util.spec_from_file_location("tao_mau_demo", os.path.join(GOC, "web", "scripts", "tao_mau_demo.py"))
tao = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tao)


@pytest.mark.parametrize("th", tao.TINH_HUONG, ids=lambda t: t["id"])
def test_tep_mau_trung_dong_co(th, tmp_path):
    duong = os.path.join(tao.DICH, f"demo_{th['id']}.json")
    assert os.path.isfile(duong), "thiếu tệp mẫu: chạy python web/scripts/tao_mau_demo.py"
    with open(duong, encoding="utf-8") as f:
        assert f.read() == tao.dung_chuoi(tao.sinh(th, str(tmp_path)))


def test_sinh_hai_lan_cung_ket_qua(tmp_path):
    th = tao.TINH_HUONG[0]
    assert tao.dung_chuoi(tao.sinh(th, str(tmp_path))) == tao.dung_chuoi(tao.sinh(th, str(tmp_path)))


@pytest.mark.parametrize("th", tao.TINH_HUONG, ids=lambda t: t["id"])
def test_tinh_huong_hop_le(th):
    """3-4 CLB, 8-15 em, đúng một CLB có thi, tổng chỗ >= số em, mọi em có >= 2 nguyện vọng."""
    assert 3 <= len(th["clubs"]) <= 4 and 8 <= len(th["students"]) <= 15
    assert sum(1 for _k, _c, thi in th["clubs"] if thi) == 1
    assert sum(c for _k, c, _t in th["clubs"]) >= len(th["students"])
    assert all(len(nv) >= 2 for _m, _t, nv in th["students"])


def test_khong_sua_ma_kiosk_khi_sinh():
    """Script chỉ ĐỌC động cơ: không ghi vào thư mục gốc kho ngoài web/tests/fixtures."""
    assert tao.DICH.startswith(os.path.join(GOC, "web", "tests"))
