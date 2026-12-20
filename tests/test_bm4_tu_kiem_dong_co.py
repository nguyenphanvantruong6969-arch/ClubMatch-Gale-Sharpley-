# -*- coding: utf-8 -*-
"""BM4: gói tự kiểm ẩn danh tái lập đúng kết quả, và scripts/tu_kiem_ket_qua.py bắt được gói bị sửa.

T1  Chạy động cơ trên dữ liệu ẩn danh (mã HS00001.. giữ thứ tự, bỏ tên và lớp) cho ĐÚNG kết quả như dữ liệu gốc, nhiều hạt giống,
    cả dữ liệu mẫu và dữ liệu sinh ngẫu nhiên có mã đủ kiểu.
T2  Gói không chứa họ tên, lớp hay mã học sinh gốc.
T3  Script tự kiểm: gói đúng -> ĐẠT; sửa một dòng kết quả, đổi hạt giống, hay sửa muối -> TRƯỢT.
Dữ liệu MÔ PHỎNG.
"""
import copy
import hashlib
import importlib.util
import json
import os
import random

import pytest

from test_w3_xuat_so_nhap import mau  # noqa: F401

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _nap(ten, duong):
    spec = importlib.util.spec_from_file_location(ten, os.path.join(GOC, *duong))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.fixture(scope="module")
def chay():
    return _nap("bm4_chay", ("web", "api", "phan_bo", "chay.py"))


@pytest.fixture(scope="module")
def tu_kiem():
    return _nap("bm4_tu_kiem", ("scripts", "tu_kiem_ket_qua.py"))


def _sinh(mau, n, seed):  # noqa: F811
    r = random.Random(seed)
    clb = [c["ma"] for c in mau["clb"]]
    so = r.sample(range(1000, 99999), n)
    hs = []
    for i in range(n):
        ma = ["HS%d" % so[i], "a%d" % so[i], "Z-%05d" % so[i], "%d" % so[i]][i % 4]
        hs.append({"ma": ma, "hoTen": "Học sinh %d" % i, "lop": r.choice(["10A1", "11B2", "9C", "12A"]),
                   "nv": [{"clb": c, "thi": False, "diem": None, "huyChuong": None} for c in r.sample(clb, r.randint(1, len(clb)))]})
    r.shuffle(hs)
    return dict(mau, hocSinh=hs)


@pytest.mark.parametrize("nguon,seed", [("mau", 1), ("mau", 42), ("sinh", 3), ("sinh", 2 ** 31 - 1)])
def test_T1_an_danh_tai_lap_dung_ket_qua(chay, mau, tmp_path, nguon, seed):  # noqa: F811
    du_lieu = mau if nguon == "mau" else _sinh(mau, 90, seed)
    goc = chay.xep(du_lieu, seed, thu_muc_tam=str(tmp_path))
    assert goc["ok"], goc["errors"]
    goi = goc["data"]["goi_tu_kiem"]
    lai = chay.xep(goi["du_lieu"], seed, thu_muc_tam=str(tmp_path))
    assert lai["ok"], lai["errors"]
    assert chay.goi_tu_kiem(goi["du_lieu"], lai["data"]["rows"]) == goi
    assert len(goi["ket_qua"]) == len(goc["data"]["rows"])


def test_T2_goi_khong_lo_danh_tinh(chay, mau, tmp_path):  # noqa: F811
    du_lieu = _sinh(mau, 40, 5)
    goi = chay.xep(du_lieu, 5, thu_muc_tam=str(tmp_path))["data"]["goi_tu_kiem"]
    chu = json.dumps(goi, ensure_ascii=False)
    for h in du_lieu["hocSinh"]:
        assert '"%s"' % h["ma"] not in chu and h["hoTen"] not in chu and h["lop"] not in chu
    assert {h["lop"] for h in goi["du_lieu"]["hocSinh"]} == {"-"}


def _goi_day_du(chay, mau, tmp_path, seed=7):  # noqa: F811
    term, muoi = "00000000-0000-4000-8000-00000000abcd", "ab" * 32
    goi = chay.xep(mau, seed, thu_muc_tam=str(tmp_path))["data"]["goi_tu_kiem"]
    return dict(goi, term_id=term, hat_giong=seed, muoi=muoi,
                cam_ket=hashlib.sha256(("%d%s%s" % (seed, term, muoi)).encode()).hexdigest())


def test_T3_script_dat_va_truot(chay, tu_kiem, mau, tmp_path):  # noqa: F811
    goi = _goi_day_du(chay, mau, tmp_path)
    assert [d for _, d, _ in tu_kiem.kiem(goi, chay, str(tmp_path))] == [True, True, True]
    sua = copy.deepcopy(goi)
    sua["ket_qua"][0][2] = "CLB999"
    assert [d for _, d, _ in tu_kiem.kiem(sua, chay, str(tmp_path))] == [True, True, False]
    assert [d for _, d, _ in tu_kiem.kiem(dict(goi, hat_giong=8), chay, str(tmp_path))][0] is False
    assert [d for _, d, _ in tu_kiem.kiem(dict(goi, muoi="cd" * 32), chay, str(tmp_path))][0] is False
    # không có mã cam kết nào để so: không đạt; mã tự chép (--cam-ket) khác mã trong gói: không đạt
    assert [d for _, d, _ in tu_kiem.kiem(dict(goi, cam_ket=None), chay, str(tmp_path))][0] is False
    assert [d for _, d, _ in tu_kiem.kiem(dict(goi, cam_ket=None), chay, str(tmp_path), goi["cam_ket"])][0] is True
    assert [d for _, d, _ in tu_kiem.kiem(goi, chay, str(tmp_path), "0" * 64)][0] is False
    p = tmp_path / "goi.json"
    p.write_text(json.dumps({"ok": True, "errors": [], "data": goi}), encoding="utf-8")
    assert tu_kiem.main([str(p)]) == 0
    assert tu_kiem.main([str(p), "--cam-ket", goi["cam_ket"]]) == 0
    assert tu_kiem.main([str(p), "--cam-ket", "1" * 64]) == 1
    p.write_text(json.dumps(sua), encoding="utf-8")
    assert tu_kiem.main([str(p)]) == 1


def test_T4_ma_co_khoang_trang_va_ma_la(chay, mau, tmp_path):  # noqa: F811
    # động cơ bỏ khoảng trắng đầu/cuối mã: gói vẫn tái lập đúng và không chứa mã gốc
    du_lieu = copy.deepcopy(mau)
    for h in du_lieu["hocSinh"]:
        h["ma"] = "  %s " % h["ma"]
    goc = chay.xep(du_lieu, 9, thu_muc_tam=str(tmp_path))["data"]
    goi = goc["goi_tu_kiem"]
    lai = chay.xep(goi["du_lieu"], 9, thu_muc_tam=str(tmp_path))["data"]
    assert chay.goi_tu_kiem(goi["du_lieu"], lai["rows"]) == goi
    # dòng có mã không có trong đầu vào: không có gói, chứ không để lộ mã gốc
    assert chay.goi_tu_kiem(mau, [["MA-LA-999", "T2", "CLB001", None, None, None]]) is None
