# -*- coding: utf-8 -*-
"""P1: sổ nhập "chỉ để máy đọc lại" (`trang_tri=False`) cho ĐÚNG cùng dữ liệu khi đọc như sổ đầy đủ, và nhanh hơn rõ.

Đường xếp web (`web/api/phan_bo/chay.py`) và nút "Chốt và xếp" của kiosk ghi một Sổ nhập rồi nạp lại ngay; ~80 % thời gian
là tô nền/kẻ viền hàng trống không ai nhìn thấy (đo: docs/kien_truc_10x/01_DO_DAC_HIEN_TRANG.md). Dữ liệu MÔ PHỎNG.
"""
import io
import json
import os
import time

import openpyxl
import pytest

import dk2_so_nhap
import so_nhap

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAU = os.path.join(GOC, "web", "tests", "fixtures", "dang_ky_mau.json")


@pytest.fixture(scope="module")
def mau():
    with open(MAU, encoding="utf-8") as f:
        return json.load(f)


def _ghi(mau, trang_tri):
    buf = io.BytesIO()
    clubs, students = dk2_so_nhap.tu_ban_mau(mau, [])
    so_nhap.ghi_so_nhap(buf, clubs, students, co_nhom=False, co_lop=True, che_do_fa=True, luon_co_cot_w=True,
                        trang_tri=trang_tri)
    return buf.getvalue()


def _doc(noi_dung):
    wb = openpyxl.load_workbook(io.BytesIO(noi_dung), read_only=True, data_only=True)
    try:
        return so_nhap.doc_so_nhap(wb)
    finally:
        wb.close()


def _gia_tri(noi_dung):
    wb = openpyxl.load_workbook(io.BytesIO(noi_dung), data_only=True)
    return {ws.title: [[o.value for o in hang] for hang in ws.iter_rows()] for ws in wb.worksheets}


def test_doc_lai_cung_du_lieu(mau):
    day_du, may = _ghi(mau, True), _ghi(mau, False)
    a, b = _doc(day_du), _doc(may)
    assert a == b and not a["loi"] and a["students"]


def test_cung_gia_tri_o_cung_sheet(mau):
    """Chỉ khác kiểu ô; tên sheet, tiêu đề và mọi giá trị giữ nguyên."""
    a, b = _gia_tri(_ghi(mau, True)), _gia_tri(_ghi(mau, False))
    assert list(a) == list(b)
    for ten in a:
        co_a = [h for h in a[ten] if any(v is not None for v in h)]
        co_b = [h for h in b[ten] if any(v is not None for v in h)]
        assert co_a == co_b, ten


def test_mac_dinh_y_nhu_cu(mau):
    """Không truyền `trang_tri` = sổ đầy đủ như trước P1 (luật 1: tham số mới mặc định giữ hành vi cũ)."""
    buf = io.BytesIO()
    clubs, students = dk2_so_nhap.tu_ban_mau(mau, [])
    so_nhap.ghi_so_nhap(buf, clubs, students, co_nhom=False, co_lop=True, che_do_fa=True, luon_co_cot_w=True)
    wb = openpyxl.load_workbook(io.BytesIO(buf.getvalue()))
    ws = wb.worksheets[1]
    assert ws.cell(row=ws.max_row, column=1).fill.fgColor.rgb.endswith("FFF8DC")


def test_nhanh_hon_ro(mau):
    def do(trang_tri):
        a = time.perf_counter()
        _ghi(mau, trang_tri)
        return time.perf_counter() - a

    do(True), do(False)                       # làm nóng import
    cham = min(do(True) for _ in range(2))
    nhanh = min(do(False) for _ in range(2))
    assert nhanh * 3 < cham, (nhanh, cham)
