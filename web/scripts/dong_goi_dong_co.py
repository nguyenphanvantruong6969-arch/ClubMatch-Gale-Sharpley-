#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""dong_goi_dong_co.py — W0 (web): chép ĐỘNG CƠ của kiosk vào web/api/_dong_co/.

    python web/scripts/dong_goi_dong_co.py            # chép
    python web/scripts/dong_goi_dong_co.py --liet-ke  # chỉ in danh sách module, không chép

Danh sách module KHÔNG gõ tay: đi theo mọi `import` nội bộ bắt đầu từ `api.py` (AST, gồm cả import
trong hàm và `__import__("x")` / `importlib.import_module("x")` với chuỗi hằng). Mã giao diện kiosk
(main.py, browser_host.py, pywebview) không được kéo vào; nếu đường import chạm tới chúng thì dừng báo lỗi.

Tệp sinh ra là BẢN SAO (gitignore): một nguồn sự thật duy nhất ở thư mục gốc kho. Chạy lại bao nhiêu lần
cũng ra cùng kết quả (xoá thư mục đích rồi chép lại).
"""

import ast
import os
import shutil
import sys

GOC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *([os.pardir] * 2)))
DICH = os.path.join(GOC, "web", "api", "_dong_co")
DIEM_VAO = "api"
# Mã giao diện / dựng gói: không bao giờ thuộc động cơ.
CAM = {"main", "browser_host", "webview", "pywebview", "tao_logo", "tao_bao_cao_docx", "recovery"}


def _module_goc():
    """Tên các module nội bộ có ở thư mục gốc (tệp .py)."""
    return {f[:-3] for f in os.listdir(GOC) if f.endswith(".py")}


def _import_cua(duong, noi_bo):
    """Các module nội bộ mà một tệp nhắc tới (kể cả import trong hàm, __import__, import_module)."""
    with open(duong, encoding="utf-8") as f:
        cay = ast.parse(f.read(), filename=duong)
    thay = set()
    for nut in ast.walk(cay):
        if isinstance(nut, ast.Import):
            thay.update(a.name.split(".")[0] for a in nut.names)
        elif isinstance(nut, ast.ImportFrom) and nut.module and nut.level == 0:
            thay.add(nut.module.split(".")[0])
        elif isinstance(nut, ast.Call) and nut.args and isinstance(nut.args[0], ast.Constant) \
                and isinstance(nut.args[0].value, str):
            ham = nut.func
            ten = ham.id if isinstance(ham, ast.Name) else getattr(ham, "attr", "")
            if ten in ("__import__", "import_module"):
                thay.add(nut.args[0].value.split(".")[0])
    return thay & noi_bo


def tim_module():
    """Bao đóng import nội bộ của api.py -> danh sách tên module đã sắp xếp."""
    noi_bo = _module_goc()
    thay, hang = set(), [DIEM_VAO]
    while hang:
        ten = hang.pop()
        if ten in thay:
            continue
        thay.add(ten)
        hang.extend(_import_cua(os.path.join(GOC, ten + ".py"), noi_bo) - thay)
    bi_cam = sorted(thay & CAM)
    if bi_cam:
        raise SystemExit("động cơ kéo theo module giao diện/dựng gói: %s" % ", ".join(bi_cam))
    return sorted(thay)


# Dữ liệu mẫu cho phép chạy trên web ở W0 (danh sách trắng, không tải lên): khoá -> tệp Sổ nhập trong du_lieu_test/.
DU_LIEU_MAU = {
    "dqt120": "SO_NHAP_DQT_120HS_HOP_LE.xlsx",
    "dqt800": "SO_NHAP_DQT_800HS_HOP_LE.xlsx",
    "doiche150": "SO_NHAP_DOI_CHE_DO_150HS.xlsx",
}


def dong_goi():
    ds = tim_module()
    if os.path.isdir(DICH):
        shutil.rmtree(DICH)
    os.makedirs(DICH)
    for ten in ds:
        shutil.copy2(os.path.join(GOC, ten + ".py"), os.path.join(DICH, ten + ".py"))
    mau = os.path.join(DICH, "du_lieu_mau")
    os.makedirs(mau)
    for tep in DU_LIEU_MAU.values():
        shutil.copy2(os.path.join(GOC, "du_lieu_test", tep), os.path.join(mau, tep))
    return ds


if __name__ == "__main__":
    if "--liet-ke" in sys.argv:
        print("\n".join(tim_module()))
    else:
        ds = dong_goi()
        print("đã chép %d module vào %s" % (len(ds), os.path.relpath(DICH, GOC)))
