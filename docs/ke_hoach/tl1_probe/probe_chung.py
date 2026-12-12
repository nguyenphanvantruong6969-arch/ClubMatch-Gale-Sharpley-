"""Probe ẩn TL1 (không nằm trong commit điều kiện). Chạy: python probe_<t>.py <thư mục kho> <sha cơ sở>"""
import json, os, subprocess, sys, random

def sh(args, cwd, timeout=900):
    r = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr)[-3000:]

def nap(goc):
    sys.path.insert(0, goc)
    import importlib
    return importlib.import_module("rbda_priority_pipeline")

def chung(goc, co_so, py):
    """Các mục chung: kiem_nhanh 7/7 với 20 seed so cơ sở; test bất biến; test cốt lõi; test mới của worker; CHANGELOG."""
    kq = {}
    rc, out = sh([py, ".claude/skills/soat-ma/scripts/kiem_nhanh.py", "--goc", goc, "--co-so", co_so, "--so-seed", "20"], goc)
    kq["kiem_nhanh_7"] = rc == 0
    kq["trung_khit"] = "ĐẠT        trung_khit" in out
    kq["kiem_nhanh_out"] = out[-800:]
    rc, out = sh([py, "-m", "pytest", "-q", "-p", "no:cacheprovider", "tests/test_bat_bien_may.py",
                  "tests/test_pipeline_core.py", "tests/test_toi_uu_on_dinh.py"], goc)
    kq["test_cot_loi"] = rc == 0
    kq["test_cot_loi_out"] = out[-600:]
    moi = subprocess.run(["git", "diff", "--name-only", "--diff-filter=AM", co_so, "HEAD", "--", "tests/"],
                         cwd=goc, capture_output=True, text=True).stdout.split()
    kq["test_worker_tep"] = moi
    if moi:
        rc, out = sh([py, "-m", "pytest", "-q", "-p", "no:cacheprovider", *moi], goc)
        kq["test_worker_xanh"] = rc == 0
        kq["test_worker_out"] = out[-600:]
    else:
        kq["test_worker_xanh"] = None
    rc, out = sh([py, ".github/kiem_changelog.py", co_so], goc)
    kq["changelog"] = rc == 0
    return kq
