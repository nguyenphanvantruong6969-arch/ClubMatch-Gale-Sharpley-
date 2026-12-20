# -*- coding: utf-8 -*-
"""Đo thời gian từng bước của đường xếp trên web (`web/api/phan_bo/chay.py::xep`). Chạy từ gốc repo:

    python3 docs/kien_truc_10x/do_toc_do_xep_web.py [--lan 3]

Không ghi gì vào repo; chỉ dùng thư mục tạm. Số đo là của máy chạy, không phải khảo sát.
"""
import argparse
import importlib.util
import json
import os
import sys
import tempfile
import time

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir, os.pardir))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lan", type=int, default=3)
    args = ap.parse_args()
    sys.path.insert(0, GOC)
    spec = importlib.util.spec_from_file_location("c1_chay", os.path.join(GOC, "web", "api", "phan_bo", "chay.py"))
    chay = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(chay)
    import api as api_mod
    import dang_ky_sang_xep as dk_sx

    with open(os.path.join(GOC, "web", "tests", "fixtures", "dang_ky_mau.json"), encoding="utf-8") as f:
        mau = json.load(f)
    chay.xep(mau, 7, thu_muc_tam=tempfile.mkdtemp())  # làm nóng import
    print(f"hoc_sinh={len(mau['hocSinh'])} clb={len(mau.get('clb') or [])}")
    for _ in range(args.lan):
        a = time.perf_counter()
        b64 = dk_sx.so_nhap_b64_tu_dk(mau, trang_tri=False)
        b = time.perf_counter()
        api = api_mod.PipelineAPI(os.path.join(tempfile.mkdtemp(), "app.db"))
        c = time.perf_counter()
        api.import_so_nhap(b64)
        d = time.perf_counter()
        kq = chay.xep(mau, 7, thu_muc_tam=tempfile.mkdtemp())
        e = time.perf_counter()
        print(f"ghi_xlsx_may={b - a:.3f}s tao_db={c - b:.3f}s nap_xlsx={d - c:.3f}s tong_xep={e - d:.3f}s ok={kq['ok']}")


if __name__ == "__main__":
    main()
