#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""do_spike.py — W0 (web): ĐO động cơ đóng gói, tại máy này (số cục bộ). In bảng + JSON.

    python web/scripts/do_spike.py [--lan N] [--dong-goi] [--url https://…/api/engine/run]

Đo trong tiến trình RIÊNG (`-I`, chỉ thấy web/api/_dong_co/), để thấy đúng thứ một hàm Vercel sẽ thấy:
  - giây khởi động (import api) = «cold» phía Python, giây nạp Sổ nhập, giây giải, theo từng bộ;
  - mã băm kết quả (sha256) mỗi bộ — để so với bản chạy trên Vercel (`--url`);
  - kích thước web/api/_dong_co (MB) và các gói bên thứ ba THỰC SỰ được import (kèm MB trong site-packages).
`--url`: gọi hàm đã triển khai (5 lần/bộ, lần đầu = lạnh), so sha256 với số cục bộ.
"""

import argparse
import json
import os
import statistics
import subprocess
import sys
import time

GOC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *([os.pardir] * 2)))
DONG_CO = os.path.join(GOC, "web", "api", "_dong_co")
ENGINE = os.path.join(GOC, "web", "api", "engine")
BO = ("dqt120", "doiche150", "dqt800")
SEED = 42

_DO = r'''
import json, os, sys, time, importlib.metadata as md
dong_co, engine, bo, seed, lan = sys.argv[1], sys.argv[2], sys.argv[3].split(","), int(sys.argv[4]), int(sys.argv[5])
os.environ["W0_DONG_CO_DIR"] = dong_co
sys.path.insert(0, engine)
t0 = time.perf_counter()
import run
run._nap_dong_co()
t_import = time.perf_counter() - t0
kq = {"seconds_import_engine": round(t_import, 3), "bo": {}}
for b in bo:
    nap, giai, tong, sha, n = [], [], [], None, 0
    for _ in range(lan):
        t = time.perf_counter()
        r = run.chay(b, seed)
        tong.append(time.perf_counter() - t)
        assert r["ok"], r["errors"]
        nap.append(r["data"]["seconds_import"]); giai.append(r["data"]["seconds_solve"])
        sha, n = r["data"]["sha256"], r["data"]["n_rows"]
    kq["bo"][b] = {"n_rows": n, "sha256": sha, "seconds_import": min(nap), "seconds_solve": min(giai),
                   "seconds_total_median": round(sorted(tong)[len(tong) // 2], 3),
                   "seconds_total_first": round(tong[0], 3)}
ngoai = set()
for ten in list(sys.modules):
    f = getattr(sys.modules[ten], "__file__", None) or ""
    if "site-packages" in f:
        ngoai.add(ten.split(".")[0])
kq["third_party_imported"] = sorted(ngoai)
print(json.dumps(kq))
'''


def _mb(duong):
    tong = 0
    for d, _, fs in os.walk(duong):
        if "__pycache__" in d:
            continue
        tong += sum(os.path.getsize(os.path.join(d, f)) for f in fs)
    return round(tong / 1048576, 2)


def _site_mb(ten):
    """MB của một gói trong site-packages của python đang chạy (không tính __pycache__)."""
    import importlib.util
    spec = importlib.util.find_spec(ten)
    if not spec or not spec.origin:
        return None
    goc = os.path.dirname(spec.origin) if spec.submodule_search_locations else spec.origin
    return _mb(goc) if os.path.isdir(goc) else round(os.path.getsize(goc) / 1048576, 2)


def do_cuc_bo(lan):
    r = subprocess.run([sys.executable, "-I", "-B", "-c", _DO, DONG_CO, ENGINE, ",".join(BO), str(SEED), str(lan)],
                       capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit("đo lỗi: " + r.stderr[-800:])
    kq = json.loads(r.stdout)
    kq["dong_co_mb"] = _mb(DONG_CO)
    kq["dong_co_ma_mb"] = _mb(DONG_CO) - _mb(os.path.join(DONG_CO, "du_lieu_mau"))
    kq["du_lieu_mau_mb"] = _mb(os.path.join(DONG_CO, "du_lieu_mau"))
    kq["third_party_mb"] = {t: _site_mb(t) for t in kq["third_party_imported"]}
    kq["python"] = sys.version.split()[0]
    return kq


def do_url(url, lan):
    import urllib.request
    kq = {}
    for b in BO:
        giay, sha = [], set()
        for _ in range(lan):
            t = time.perf_counter()
            req = urllib.request.Request(url, data=json.dumps({"dataset": b, "seed": SEED}).encode(),
                                         headers={"Content-Type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=120) as f:
                d = json.loads(f.read())
            giay.append(round(time.perf_counter() - t, 2))
            sha.add(d["data"]["sha256"] if d.get("ok") else "LOI")
        kq[b] = {"first_s": giay[0], "warm_median_s": statistics.median(giay[1:]) if lan > 1 else None, "sha256": sorted(sha)}
    return kq


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lan", type=int, default=5)
    ap.add_argument("--dong-goi", action="store_true", help="đóng gói lại trước khi đo")
    ap.add_argument("--url", default="")
    a = ap.parse_args()
    if a.dong_goi or not os.path.isdir(DONG_CO):
        subprocess.run([sys.executable, os.path.join(GOC, "web", "scripts", "dong_goi_dong_co.py")], check=True)
    cb = do_cuc_bo(a.lan)
    print(json.dumps(cb, indent=2, ensure_ascii=False))
    if a.url:
        tu = do_url(a.url, a.lan)
        print(json.dumps(tu, indent=2))
        for b in BO:
            print(b, "KHỚP" if tu[b]["sha256"] == [cb["bo"][b]["sha256"]] else "LỆCH")
