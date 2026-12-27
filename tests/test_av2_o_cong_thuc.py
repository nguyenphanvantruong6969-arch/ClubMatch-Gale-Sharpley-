"""AV2 (ASVS 1.2.10): mọi sổ Excel do phần mềm ghi coi chữ mở đầu bằng = + - @ tab là CHỮ và gắn dấu nháy đơn của Excel."""

import os
import re

import openpyxl
import pytest

import fa_bien_ban as bb
import so_excel
import so_nhap as sn

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XAU = ['=HYPERLINK("http://x.example","a")', "+1+1", "-2+3", "@SUM(A1)", "\tcmd"]


def _o(wb, chu):
    return [c for ws in wb.worksheets for r in ws.iter_rows() for c in r if c.value == chu]


@pytest.mark.parametrize("chu", XAU)
def test_giu_o_la_chu(chu):
    ws = openpyxl.Workbook().active
    c = ws.cell(1, 1, chu)
    sn.giu_o_la_chu(c)
    assert (c.data_type, c.quotePrefix, c.value) == ("s", True, chu)


def test_so_that_va_chu_thuong_khong_bi_dung_toi():
    ws = openpyxl.Workbook().active
    for v in (-5, 3.5, "Nguyễn Văn An", "0123", None, ""):
        c = ws.cell(1, 1, v)
        truoc = c.data_type
        sn.giu_o_la_chu(c)
        assert (c.data_type, c.quotePrefix) == (truoc, False), v


def test_so_nhap_co_dau_nhay_va_doc_lai_nguyen_van(tmp_path):
    tep = tmp_path / "so.xlsx"
    ten = [x for x in XAU if not x.startswith("\t")]  # đường đọc cắt khoảng trắng hai đầu
    clubs = [{"club_id": "a", "name": "CLB A", "buoi": "T2", "capacity": 5}]
    students = [{"student_id": f"HS{i}", "name": t, "prefs": {"T2": ["a"]}} for i, t in enumerate(ten)]
    sn.ghi_so_nhap(str(tep), clubs=clubs, students=students)
    wb = openpyxl.load_workbook(tep)
    for t in ten:
        o = _o(wb, t)
        assert o and all(c.data_type == "s" and c.quotePrefix for c in o), t


def test_so_ket_qua_va_bien_ban(tmp_path):
    wb = openpyxl.Workbook()
    trang = so_excel.Trang(wb.active)
    for i, t in enumerate(XAU, 1):
        trang.o(i, 1, t)
    tep = tmp_path / "kq.xlsx"
    wb.save(tep)
    lai = openpyxl.load_workbook(tep)
    assert all(_o(lai, t)[0].quotePrefix for t in XAU)

    dem = {t: {"n_hoc_sinh": 1, "n_xep": 1} for t in XAU[:4]}
    tep = str(tmp_path / "bb.xlsx")
    bb.ghi_xlsx(bb.tao_ban_ghi("Kỳ 1", "t", "d", 1, {}, dem), tep)
    lai = openpyxl.load_workbook(tep)
    assert all(_o(lai, t)[0].quotePrefix for t in XAU[:4])


def test_moi_noi_ghi_o_tu_du_lieu_deu_qua_mot_ham():
    """Nơi ghi Excel mới mà quên hàm chung thì test này đỏ."""
    for ten in sorted(os.listdir(GOC)):
        if ten.endswith(".py"):
            with open(os.path.join(GOC, ten), encoding="utf-8") as f:
                ma = f.read()
            if re.search(r"openpyxl\.Workbook\(|\bWorkbook\(\)", ma):
                assert "giu_o_la_chu" in ma or "so_excel" in ma, ten


def test_so_de_thi_va_xem_lai_dap_an(tmp_path):
    import sys

    sys.path.insert(0, os.path.join(GOC, "mau_forms_thi_clb"))
    import so_de_thi
    import tao_mau_forms

    cau = [{"cau": "=2+3", "lua_chon": ["-5", "+5", "@", "6"], "dap_an": 0}]
    clb = {"club_id": "a", "name": "=CLB", "buoi": "T2", "loai": "SELECTIVE", "de_thi": cau}
    a = so_de_thi.ghi_mau_kiosk(str(tmp_path / "de.xlsx"), [clb], {"cau_lac_bo": [clb]})
    b = tao_mau_forms.ghi_xem_lai_dap_an({"cau_lac_bo": [clb]}, str(tmp_path / "xem.xlsx"))
    for tep, cac in ((a, ["=2+3", "-5", "+5", "@", "=CLB"]), (b, ["=2+3", "=CLB"])):
        wb = openpyxl.load_workbook(tep)
        for t in cac:
            o = _o(wb, t)
            assert o and all(c.data_type == "s" and c.quotePrefix for c in o), (tep, t)
