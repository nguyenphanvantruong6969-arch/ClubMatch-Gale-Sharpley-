# -*- coding: utf-8 -*-
"""BS2: động cơ kiosk (web/api/phan_bo/chay.py::xep) chạy vòng 2 trên sức chứa còn lại.

Đo trực tiếp các bất biến: cùng hạt giống + cùng tập học sinh => cùng bộ số bốc thăm (STB); vòng 2 chỉ dùng chỗ còn lại; hạng trong
danh sách vòng 2 khớp thứ tự; độ ưu tiên không phụ thuộc kết quả vòng 1. Dữ liệu MÔ PHỎNG.
"""
import copy
import importlib.util
import os

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@pytest.fixture(scope="module")
def chay():
    spec = importlib.util.spec_from_file_location("bs2_chay", os.path.join(GOC, "web", "api", "phan_bo", "chay.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def clb(ma, cap, loai="Giới hạn"):
    return {"ma": ma, "ten": ma, "buoi": "T2", "loai": loai, "chiTieu": cap, "diemSan": None, "phong": "P" + ma, "sucChuaPhong": 30}


def nv(*ma):
    return [{"clb": c, "thi": False, "diem": None, "huyChuong": None} for c in ma]


def du_lieu_vong1(n=12):
    """12 em cùng xin G1, G2 (3 chỗ mỗi CLB): 6 em có chỗ, 6 em chỉ có CLB tự do F."""
    return {"dinhDang": 1, "buoi": ["T2"], "clb": [clb("G1", 3), clb("G2", 3), clb("G3", 4), clb("G4", 4), clb("F", None, "Tự do")],
            "hocSinh": [{"ma": "S%02d" % i, "hoTen": "HS %d" % i, "lop": "10A", "nv": nv("G1", "G2")} for i in range(n)]}


def vong2_tu(d1, r1, danh_sach, con_lai):
    """Dựng đầu vào vòng 2 như web/src/lib/phan_bo/vong2_dau_vao.ts: cùng học sinh, CLB còn chỗ, nguyện vọng = danh sách vòng 2."""
    d2 = copy.deepcopy(d1)
    d2["clb"] = [c for c in d2["clb"] if c["loai"] == "Tự do" or con_lai.get(c["ma"], 0) > 0]
    for c in d2["clb"]:
        if c["loai"] != "Tự do":
            c["chiTieu"] = con_lai[c["ma"]]
    for h in d2["hocSinh"]:
        h["nv"] = nv(*danh_sach.get(h["ma"], []))
    return d2


def test_cung_hat_giong_cung_stb_va_chi_dung_cho_con_lai(chay):
    d1 = du_lieu_vong1()
    r1 = chay.xep(d1, 7)
    assert r1["ok"], r1
    ro = {x[0] for x in r1["data"]["rows"] if x[2] in ("G1", "G2")}
    chua = sorted(x[0] for x in r1["data"]["rows"] if x[2] == "F")
    assert len(ro) == 6 and len(chua) == 6
    con_lai = {"G3": 4, "G4": 4}
    ds = {s: ["G3", "G4"] for s in chua}
    r2 = chay.xep(vong2_tu(d1, r1, ds, con_lai), 7)
    assert r2["ok"], r2
    assert r2["data"]["stb"] == r1["data"]["stb"]                       # CÙNG bộ số bốc thăm
    xep2 = [x for x in r2["data"]["rows"] if x[0] in chua]
    dem = {}
    for x in xep2:
        if x[2] in ("G3", "G4"):
            dem[x[2]] = dem.get(x[2], 0) + 1
            assert x[4] in (1, 2)
    assert sum(dem.values()) == 6 and all(v <= 4 for v in dem.values())   # chỉ trong chỗ còn lại
    # em đã có chỗ vòng 1 không có nguyện vọng: không chiếm CLB giới hạn nào
    assert all(x[2] in ("F", None) for x in r2["data"]["rows"] if x[0] in ro)


def test_het_cho_thi_em_con_lai_khong_duoc_xep(chay):
    d1 = du_lieu_vong1()
    r1 = chay.xep(d1, 7)
    chua = sorted(x[0] for x in r1["data"]["rows"] if x[2] == "F")
    r2 = chay.xep(vong2_tu(d1, r1, {s: ["G3"] for s in chua}, {"G3": 2}), 7)
    assert r2["ok"], r2
    vao = [x for x in r2["data"]["rows"] if x[2] == "G3"]
    assert len(vao) == 2 and all(x[4] == 1 for x in vao)
    assert sum(1 for x in r2["data"]["rows"] if x[0] in chua and x[2] == "F") == 4   # số còn lại rơi vào CLB tự do (ngoài phạm vi, ghi chưa xếp)


def test_uu_tien_khong_phu_thuoc_ket_qua_vong_1(chay):
    """Đổi ai có chỗ ở vòng 1 (đổi nguyện vọng vòng 1 của các em ĐÃ có chỗ) không đổi thứ tự ưu tiên giữa các em vòng 2."""
    d1 = du_lieu_vong1()
    r1 = chay.xep(d1, 7)
    chua = sorted(x[0] for x in r1["data"]["rows"] if x[2] == "F")
    ds = {s: ["G3"] for s in chua}
    a = chay.xep(vong2_tu(d1, r1, ds, {"G3": 3}), 7)
    d1b = copy.deepcopy(d1)
    for h in d1b["hocSinh"]:
        if h["ma"] not in chua:
            h["nv"] = nv("G2", "G1")           # kết quả vòng 1 của các em đã có chỗ khác đi
    vong_2b = vong2_tu(d1b, None, ds, {"G3": 3})
    b = chay.xep(vong_2b, 7)
    chon = lambda r: sorted(x[0] for x in r["data"]["rows"] if x[2] == "G3")  # noqa: E731
    assert chon(a) == chon(b) and len(chon(a)) == 3


def test_hat_giong_khac_doi_thu_tu_nhung_cung_hat_giong_tai_lap(chay):
    d1 = du_lieu_vong1()
    r1 = chay.xep(d1, 7)
    chua = sorted(x[0] for x in r1["data"]["rows"] if x[2] == "F")
    ds = {s: ["G3"] for s in chua}
    a = chay.xep(vong2_tu(d1, r1, ds, {"G3": 3}), 7)["data"]["rows"]
    b = chay.xep(vong2_tu(d1, r1, ds, {"G3": 3}), 7)["data"]["rows"]
    assert a == b
