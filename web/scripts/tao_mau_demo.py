#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""tao_mau_demo.py — W1 (web): sinh 3 tình huống nhỏ cho trang /demo bằng ĐỘNG CƠ THẬT của kiosk.

    python web/scripts/tao_mau_demo.py            # ghi web/tests/fixtures/demo_*.json
    python web/scripts/tao_mau_demo.py --kiem     # chỉ so với tệp đang có (thoát 1 nếu lệch)

Mỗi tình huống: dựng Sổ nhập nhỏ trong bộ nhớ -> PipelineAPI.import_so_nhap -> run_pipeline(seed) với cấu hình
MẶC ĐỊNH, chỉ tắt huy chương (không nhóm giữ chỗ) -> đọc match_results và số bốc thăm (stb) ra JSON.
Bản mini bằng TypeScript (web/src/lib/demo/engine.ts) phải ra đúng `expected` này; vitest và pytest cùng kiểm.
Đầu ra xác định (cùng seed, cùng dữ liệu -> cùng byte), nên tests/test_w1_mau_demo.py sinh lại và so.
"""

import base64
import io
import json
import os
import shutil
import sys
import tempfile

GOC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, os.pardir))
DICH = os.path.join(GOC, "web", "tests", "fixtures")
if GOC not in sys.path:
    sys.path.insert(0, GOC)

# Mỗi CLB: (khoá, chỉ tiêu, có thi). Khoá dùng làm Mã CLB; tên hiển thị lấy từ i18n của web.
# Mỗi học sinh: (mã, tên, [(khoá CLB, điểm thi hoặc None), ...]) theo thứ tự nguyện vọng.
TINH_HUONG = [
    {
        "id": "co-ban", "seed": 11,
        "clubs": [("robot", 2, True), ("drama", 3, False), ("chess", 3, False)],
        "students": [
            ("S01", "An", [("robot", 9), ("drama", None), ("chess", None)]),
            ("S02", "Bình", [("robot", 8), ("chess", None), ("drama", None)]),
            ("S03", "Chi", [("robot", 7), ("drama", None), ("chess", None)]),
            ("S04", "Dũng", [("drama", None), ("robot", 10), ("chess", None)]),
            ("S05", "Giang", [("robot", 6), ("chess", None), ("drama", None)]),
            ("S06", "Hà", [("drama", None), ("chess", None)]),
            ("S07", "Khoa", [("chess", None), ("drama", None)]),
            ("S08", "Lan", [("drama", None), ("chess", None), ("robot", None)]),
        ],
    },
    {
        "id": "bang-diem", "seed": 23,
        "clubs": [("robot", 3, True), ("drama", 3, False), ("chess", 2, False), ("garden", 3, False)],
        "students": [
            ("S01", "An", [("robot", 8), ("drama", None), ("garden", None)]),
            ("S02", "Bình", [("robot", 8), ("chess", None), ("garden", None)]),
            ("S03", "Chi", [("robot", 8), ("drama", None), ("chess", None)]),
            ("S04", "Dũng", [("robot", 7), ("chess", None), ("drama", None)]),
            ("S05", "Giang", [("robot", 7), ("garden", None), ("drama", None)]),
            ("S06", "Hà", [("robot", 9), ("drama", None), ("chess", None)]),
            ("S07", "Khoa", [("drama", None), ("robot", 8), ("garden", None)]),
            ("S08", "Lan", [("chess", None), ("drama", None), ("garden", None)]),
            ("S09", "Mai", [("chess", None), ("garden", None)]),
            ("S10", "Nam", [("drama", None), ("chess", None), ("garden", None)]),
        ],
    },
    {
        "id": "day-chuyen", "seed": 37,
        "clubs": [("robot", 3, True), ("drama", 4, False), ("chess", 3, False), ("garden", 4, False)],
        "students": [
            ("S01", "An", [("robot", 9), ("drama", None), ("chess", None)]),
            ("S02", "Bình", [("robot", 6), ("drama", None), ("garden", None)]),
            ("S03", "Chi", [("robot", 8), ("chess", None), ("garden", None)]),
            ("S04", "Dũng", [("drama", None), ("chess", None), ("garden", None)]),
            ("S05", "Giang", [("drama", None), ("robot", 7), ("garden", None)]),
            ("S06", "Hà", [("drama", None), ("chess", None), ("garden", None)]),
            ("S07", "Khoa", [("drama", None), ("garden", None), ("chess", None)]),
            ("S08", "Lan", [("drama", None), ("chess", None), ("garden", None)]),
            ("S09", "Mai", [("chess", None), ("drama", None), ("garden", None)]),
            ("S10", "Nam", [("chess", None), ("drama", None), ("garden", None)]),
            ("S11", "Oanh", [("chess", None), ("robot", 5), ("garden", None)]),
            ("S12", "Phúc", [("robot", 7), ("garden", None), ("chess", None)]),
            ("S13", "Quân", [("garden", None), ("drama", None), ("chess", None)]),
            ("S14", "Rồng", [("drama", None), ("garden", None), ("chess", None)]),
        ],
    },
]

TEN_CLB = {"robot": "Robot", "drama": "Drama", "chess": "Chess", "garden": "Garden"}


def _so_nhap(tinh_huong):
    """Sổ nhập .xlsx (bytes) đúng bố cục của kiosk: sheet «1. CLB» và «2. Học sinh» (2 hàng tiêu đề)."""
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "1. CLB"
    ws.append(["Tên CLB", "Buổi", "Chỉ tiêu", "Suất ưu tiên", "Nhóm ưu tiên", "Mã CLB"])
    for khoa, cho, _thi in tinh_huong["clubs"]:
        ws.append([TEN_CLB[khoa], None, cho, None, None, khoa])
    hs = wb.create_sheet("2. Học sinh")
    so_nv = max(len(h[2]) for h in tinh_huong["students"])
    hs.append(["Mã HS", "Họ tên", "Nhóm ưu tiên"] + [f"Nguyện vọng {i + 1}" if j == 0 else None
                                                      for i in range(so_nv) for j in range(3)])
    hs.append([None, None, None] + ["CLB", "Điểm thi", "Điểm quyết tâm"] * so_nv)
    for ma, ten, nv in tinh_huong["students"]:
        dong = [ma, ten, None]
        for khoa, diem in nv:
            dong += [TEN_CLB[khoa], diem, None]
        hs.append(dong)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def sinh(tinh_huong, thu_muc_tam=None):
    """Chạy động cơ thật cho MỘT tình huống; trả dict sẽ ghi ra JSON."""
    import api as api_mod
    import cau_hinh_ws
    tam = tempfile.mkdtemp(prefix="w1_", dir=thu_muc_tam)
    try:
        api = api_mod.PipelineAPI(os.path.join(tam, "app.db"))
        # Cấu hình mặc định của kiosk, CHỈ tắt điểm quyết tâm/huy chương (rules.wharton): tình huống mini không có
        # huy chương, nên thứ tự ưu tiên chỉ còn điểm thi rồi số bốc thăm. Không đổi gì khác.
        cau_hinh_ws.ghi_cau_hinh(api.db_path, {"rules": {"wharton": False}})
        nap = api.import_so_nhap(base64.b64encode(_so_nhap(tinh_huong)).decode())
        assert nap["ok"], nap["errors"]
        kq = api.run_pipeline(seed=tinh_huong["seed"])
        assert kq["ok"], kq["errors"]
        with api._ket_noi_doc() as cur:
            rows = list(cur.execute(
                "SELECT student_id, club_id, rank_in_student_pref FROM match_results ORDER BY student_id"))
            stb = dict(cur.execute("SELECT student_id, stb_number FROM students"))
            ten_ma = dict(cur.execute("SELECT name, club_id FROM clubs"))
        ma_clb = {khoa: ten_ma[TEN_CLB[khoa]] for khoa, _c, _t in tinh_huong["clubs"]}
    finally:
        shutil.rmtree(tam, ignore_errors=True)
    nguoc = {v: k for k, v in ma_clb.items()}
    xep = {sid: (nguoc[cid] if cid is not None else None) for sid, cid, _r in rows}
    hang = {sid: r for sid, _c, r in rows}
    return {
        "id": tinh_huong["id"],
        "seed": tinh_huong["seed"],
        "source": "kiosk run_pipeline, default config, no reserve groups, no medals",
        "clubs": [{"id": k, "capacity": c, "selective": t} for k, c, t in tinh_huong["clubs"]],
        "students": [
            {"id": ma, "name": ten, "lottery": stb[ma],
             "prefs": [{"club": k, "score": d} for k, d in nv]}
            for ma, ten, nv in tinh_huong["students"]
        ],
        "expected": {
            "assignment": {ma: xep.get(ma) for ma, _t, _n in tinh_huong["students"]},
            "choiceRank": {ma: hang.get(ma) for ma, _t, _n in tinh_huong["students"]},
        },
    }


def dung_chuoi(mau):
    return json.dumps(mau, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def main(argv):
    kiem = "--kiem" in argv
    os.makedirs(DICH, exist_ok=True)
    lech = 0
    for th in TINH_HUONG:
        chuoi = dung_chuoi(sinh(th))
        duong = os.path.join(DICH, f"demo_{th['id']}.json")
        if kiem:
            cu = None
            if os.path.isfile(duong):
                with open(duong, encoding="utf-8") as f:
                    cu = f.read()
            if cu != chuoi:
                lech += 1
                print("LECH", duong)
        else:
            with open(duong, "w", encoding="utf-8", newline="\n") as f:
                f.write(chuoi)
            print("ghi", duong)
    return 1 if lech else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
