# -*- coding: utf-8 -*-
"""GL5: web và kiosk ra CÙNG kết quả từng dòng trên nhiều bộ dữ liệu: nhiều buổi, CLB Tự do / Giới hạn / Tuyển chọn (có và không
thi), điểm hoà, chỗ giữ từ nhóm dự trữ. Bổ sung cho `test_c1_phan_bo_dong_co.py` (một bộ mẫu).

  * Bộ không có chỗ giữ: kiosk đi đúng đường người dùng (bảng `dk_*` -> "Chốt và xếp").
  * Bộ có chỗ giữ: kiosk không có màn đăng ký giữ chỗ, nên đường kiosk là nhập Sổ nhập (sheet "Giữ chỗ") rồi `run_pipeline`.
  * Đường web: `web/api/phan_bo/chay.py::xep` chạy trên BẢN SAO động cơ `web/api/_dong_co/` trong tiến trình riêng, như trên Vercel.
Dữ liệu MÔ PHỎNG.
"""
import json
import os
import random
import shutil
import sqlite3
import subprocess
import sys

import pytest

import cau_hinh_ws as ch
import dk2_so_nhap
from api import PipelineAPI
from test_w3_xuat_so_nhap import _dung_kiosk, ok

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHAY_PY = os.path.join(GOC, "web", "api", "phan_bo", "chay.py")
MED = ("Vàng", "Bạc", "Đồng")
# (tên, hạt giống sinh dữ liệu, số học sinh, số buổi, số CLB mỗi buổi, giữ chỗ)
BO = [("mot_buoi", 11, 30, 1, 4, False), ("hai_buoi_chat", 12, 60, 2, 4, False), ("ba_buoi", 13, 45, 3, 4, False),
      ("hai_tram", 14, 200, 2, 5, False), ("giu_cho_nho", 15, 40, 2, 4, True), ("giu_cho_lon", 16, 150, 3, 5, True)]
HAT = (7, 2024)


def sinh(hat, n_hs, n_buoi, clb_moi_buoi, giu):
    r = random.Random(hat)
    buoi = ["T%d" % (i + 2) for i in range(n_buoi)]
    clb = []
    for b in buoi:
        for j in range(clb_moi_buoi):
            k = len(clb) + 1
            loai = ("Tự do", "Giới hạn", "Tuyển chọn", "Giới hạn", "Tuyển chọn")[j]
            clb.append({"ma": "CLB%03d" % k, "ten": "CLB %02d" % k, "buoi": b, "loai": loai,
                        "chiTieu": None if loai == "Tự do" else r.randint(2, max(3, n_hs // (clb_moi_buoi + 1))),
                        "diemSan": 5 if loai == "Tuyển chọn" else None, "phong": "P%d" % k, "sucChuaPhong": n_hs})
    hs = []
    for i in range(n_hs):
        nv = []
        for b in buoi:
            ds = [c for c in clb if c["buoi"] == b]
            huy = 0
            for c in r.sample(ds, r.randint(1, len(ds))):
                thi = c["loai"] == "Tuyển chọn" and r.random() < 0.8
                med = None
                if c["loai"] != "Tự do" and huy < 3:
                    med, huy = MED[huy], huy + 1
                nv.append({"clb": c["ma"], "thi": thi, "diem": r.choice((3, 5, 6, 6, 7, 8, 9)) if thi else None,
                           "huyChuong": med})
        hs.append({"ma": "S%04d" % i, "hoTen": "HS %d" % i, "lop": "10A%d" % (i % 5), "nv": nv})
    d = {"dinhDang": 1, "buoi": buoi, "clb": clb, "hocSinh": hs}
    if giu:
        gc = []
        for c in clb:
            if c["loai"] == "Tự do":
                continue
            chon = [h for h in hs if any(v["clb"] == c["ma"] for v in h["nv"])]
            for h in r.sample(chon, min(len(chon), r.randint(1, min(3, c["chiTieu"])))):
                gc.append({"clb": c["ma"], "hs": h["ma"]})
        d["giuCho"] = gc
    return d


def _dong(db_path):
    c = sqlite3.connect(db_path)
    try:
        mr = [list(x) for x in c.execute("SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                                         "FROM match_results ORDER BY student_id, buoi")]
        stb = [list(x) for x in c.execute("SELECT student_id, stb_number FROM students ORDER BY student_id")]
    finally:
        c.close()
    return mr, stb


def _web(d, seed, thu_muc):
    """Chạy `xep` trong tiến trình riêng, sys.path chỉ có bản sao động cơ (không có mã ở gốc kho)."""
    tep = thu_muc / "vao.json"
    tep.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    ma = ("import importlib.util, json, sys\n"
          "s = importlib.util.spec_from_file_location('c', sys.argv[1]); m = importlib.util.module_from_spec(s)\n"
          "s.loader.exec_module(m)\n"
          "kq = m.xep(json.load(open(sys.argv[2], encoding='utf-8')), int(sys.argv[3]))\n"
          "import api\n"
          "assert '_dong_co' in api.__file__, api.__file__\n"
          "sys.stdout.buffer.write(json.dumps(kq).encode('utf-8'))\n")
    env = {k: v for k, v in os.environ.items() if k != "PYTHONPATH"}
    r = subprocess.run([sys.executable, "-P", "-c", ma, CHAY_PY, str(tep), str(seed)], capture_output=True,
                       cwd=str(thu_muc), env=env)
    assert r.returncode == 0, r.stderr.decode("utf-8", "replace")[-2000:]
    kq = json.loads(r.stdout)
    assert kq["ok"], kq["errors"]
    return kq["data"]


@pytest.fixture(scope="module", autouse=True)
def ban_sao_dong_co():
    subprocess.run([sys.executable, os.path.join(GOC, "web", "scripts", "dong_goi_dong_co.py")], check=True, capture_output=True)


def _xep_kiosk(d, seed, tmp_path):
    k = tmp_path / "kiosk"
    k.mkdir()
    if "giuCho" in d:
        so = str(k / "so.xlsx")
        dk2_so_nhap.ghi_tu_ban_mau(d, so)
        api = PipelineAPI(str(k / "app.db"))
        cfg = ch.doc_cau_hinh(api.db_path)
        ch.ghi_cau_hinh(api.db_path, {**cfg, "rules": {**(cfg.get("rules") or {}), "fa_daa": True, "wharton": True}})
        import base64
        with open(so, "rb") as f:
            ok(api.import_so_nhap(base64.b64encode(f.read()).decode("ascii")))
        assert api.run_pipeline(seed=seed)["ok"]
    else:
        api, qt = _dung_kiosk(k, d)
        ok(api.dk_chot_va_xep(qt, seed))
    return _dong(api.db_path)


@pytest.mark.parametrize("ten,hat,n_hs,n_buoi,n_clb,giu", BO, ids=[b[0] for b in BO])
def test_web_va_kiosk_khop_tung_dong(tmp_path, ten, hat, n_hs, n_buoi, n_clb, giu):
    d = sinh(hat, n_hs, n_buoi, n_clb, giu)
    seed = HAT[hat % 2]
    mr_k, stb_k = _xep_kiosk(d, seed, tmp_path)
    w = _web(d, seed, tmp_path)
    assert mr_k and w["rows"] == mr_k
    assert w["stb"] == stb_k
    # bộ dữ liệu phải đủ "khó": có em không được nguyện vọng đầu (CLB chật), và có giữ chỗ khi bộ đó khai
    assert any(r[4] != 1 for r in w["rows"])
    assert not giu or d["giuCho"]
    shutil.rmtree(tmp_path / "kiosk", ignore_errors=True)
