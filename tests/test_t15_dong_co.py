# -*- coding: utf-8 -*-
"""T1-5 "Cơ hội thứ hai" (doi_clb): động cơ trên phần chỗ dư.

Web xếp doi_clb bằng ĐÚNG động cơ của vòng chính (`web/api/phan_bo/chay.py` -> FA-DAA -> `chay_fa_daa`), với: cùng tập học sinh và
cùng số bốc thăm, CLB giới hạn có sức chứa = chỗ dư (0 khi còn người chờ C6), chỉ người xin có danh sách, CLB tự do nhận mọi người.
Ở đây đo trực tiếp trên lõi `chay_fa_daa` (nhanh) với ≥ 200 thị trường nhỏ ngẫu nhiên, và một lần qua đường web đầy đủ (`chay.xep`).
Bước chặn trần rời CLB / min_members (sau động cơ) kiểm ở vitest (`web/tests/t15_doi_clb.test.ts`). Dữ liệu MÔ PHỎNG.
"""
import copy
import importlib.util
import itertools
import os
import random

import pytest

import fa_daa
import rbda_priority_pipeline as rp

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N_THI_TRUONG = 200


def thi_truong(seed):
    """Một buổi: T (tự do) + 2..4 CLB giới hạn/tuyển chọn với CHỖ DƯ 0..2 (0 = đóng: còn người chờ C6 hoặc hết chỗ).
    Mỗi em có CLB hiện tại (vòng 1); khoảng một nửa xin đổi, danh sách chỉ gồm CLB đang mở khác CLB của em."""
    r = random.Random(seed)
    n = r.randint(5, 10)
    sids = ["s%02d" % i for i in range(n)]
    clubs = {"T": {"capacity": 1, "reserve_capacity": 0, "reserve_group": None, "buoi": "b1"}}
    fa = {"T": {"loai": "TU_DO", "diem_san": None, "so_toi_thieu": None, "suc_chua_phong": None}}
    for k in range(r.randint(2, 4)):
        cid = "C%d" % k
        loai = r.choice(["GIOI_HAN", "GIOI_HAN", "TUYEN_CHON"])
        clubs[cid] = {"capacity": r.randint(0, 2), "reserve_capacity": 0, "reserve_group": None, "buoi": "b1"}
        fa[cid] = {"loai": loai, "diem_san": r.randint(3, 7) if loai == "TUYEN_CHON" else None, "so_toi_thieu": None,
                   "suc_chua_phong": None}
    mo = [c for c in clubs if c == "T" or clubs[c]["capacity"] > 0]
    hien_tai = {s: r.choice(list(clubs)) for s in sids}
    stb = dict(zip(sids, r.sample(range(1, n + 1), n)))
    students = {s: {"stb": stb[s], "reserve_group": None} for s in sids}
    diem = {c: {} for c in clubs}
    huy = {}
    for s in sids:                                   # điểm và huy chương là ĐẦU VÀO vòng 1 (đóng băng), không phụ thuộc danh sách mới
        for c in clubs:
            if fa[c]["loai"] == "TUYEN_CHON" and r.random() < 0.7:
                diem[c][s] = float(r.randint(0, 10))
        gh = [c for c in clubs if fa[c]["loai"] != "TU_DO"]
        huy[s] = dict(zip(gh, r.sample((60, 30, 10) + (0,) * len(gh), len(gh))))
    prefs = {}
    for s in sids:
        if r.random() < 0.5:
            continue
        ds = [c for c in mo if c != hien_tai[s] and r.random() < 0.7]
        r.shuffle(ds)
        if ds:
            prefs[s] = ds
    ticks = {c: [s for s in prefs if c in prefs[s] and s in diem[c]] for c in clubs}
    return dict(students=students, clubs=clubs, tested_scores=diem, applicants=rp.hop_ung_vien(ticks, prefs),
                preferences=prefs, stb_lottery=stb, fa_clb=fa, giu_cho=[], huy_chuong=huy)


def chay_dc(bo, seed=0):
    """Như đường web: không chạy bước dự phòng (em không được xếp vào CLB trong danh sách thì ở lại chỗ cũ)."""
    return fa_daa.chay_fa_daa(**{**copy.deepcopy(bo), "seed": seed, "buoc_fallback": False})


def ket_qua(kq, s):
    return kq.ket_qua.assignment.get(s, {}).get("b1")


def hang(bo, s, c):
    ds = bo["preferences"].get(s, [])
    return ds.index(c) if c in ds else len(ds)       # ở lại chỗ cũ = kém hơn mọi CLB em xin


@pytest.mark.parametrize("seed", range(N_THI_TRUONG))
def test_cho_du_tuyen_chon_va_on_dinh(seed):
    bo = thi_truong(seed)
    kq = chay_dc(bo, seed)
    dem = {}
    for s in bo["students"]:
        c = ket_qua(kq, s)
        if c is None:
            continue
        assert s in bo["preferences"] and c in bo["preferences"][s], (s, c)     # chỉ người xin, chỉ CLB trong danh sách
        dem[c] = dem.get(c, 0) + 1
        if bo["fa_clb"][c]["loai"] == "TUYEN_CHON":                            # luật vòng chính: đã thi và đạt sàn
            d = bo["tested_scores"][c].get(s)
            assert d is not None and d >= bo["fa_clb"][c]["diem_san"], (s, c, d)
    for c, n in dem.items():
        if bo["fa_clb"][c]["loai"] != "TU_DO":
            assert n <= bo["clubs"][c]["capacity"], (c, n)                       # không vượt chỗ dư (0 = CLB đóng)
    on_dinh = rp.verify_stability_tuan(kq.ket_qua, kq.clubs, kq.preferences, kq.reserve_fn)
    assert all(not v for v in on_dinh.values()), on_dinh                        # không có cặp chặn giữa những người xin


@pytest.mark.parametrize("seed", range(N_THI_TRUONG))
def test_hoan_vi_hay_cat_danh_sach_khong_co_loi(seed):
    bo = thi_truong(seed)
    goc = chay_dc(bo, seed)
    for s, ds in list(bo["preferences"].items())[:3]:
        that = hang(bo, s, ket_qua(goc, s))
        bien = set(itertools.permutations(ds)) if len(ds) <= 4 else {tuple(ds[::-1])}
        bien |= {tuple(ds[:k]) for k in range(len(ds))}                       # cắt danh sách (kể cả rỗng)
        for hv in bien:
            bo2 = copy.deepcopy(bo)
            if hv:
                bo2["preferences"][s] = list(hv)
            else:
                del bo2["preferences"][s]
            bo2["applicants"] = rp.hop_ung_vien({c: [x for x in bo2["preferences"] if c in bo2["preferences"][x] and x in bo2["tested_scores"][c]]
                                                 for c in bo2["clubs"]}, bo2["preferences"])
            assert hang(bo, s, ket_qua(chay_dc(bo2, seed), s)) >= that, (s, ds, hv)


def test_da_thu_du_nhieu_bien_the():
    tong = sum(len(ds) for seed in range(N_THI_TRUONG) for ds in list(thi_truong(seed)["preferences"].values())[:3])
    assert tong > 600


def test_khong_ai_khong_xin_bi_dong_den():
    """Người không xin không có trong kết quả (ở lại chỗ cũ): đổi danh sách của người xin không đổi gì của họ."""
    for seed in range(50):
        bo = thi_truong(seed)
        kq = chay_dc(bo, seed)
        assert all(ket_qua(kq, s) is None for s in bo["students"] if s not in bo["preferences"])


# ------------------------------------------------------------------ một lần qua đường web đầy đủ (động cơ kiosk)
@pytest.fixture(scope="module")
def chay():
    spec = importlib.util.spec_from_file_location("t15_chay", os.path.join(GOC, "web", "api", "phan_bo", "chay.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def _clb(ma, cap, loai="Giới hạn", san=None):
    return {"ma": ma, "ten": ma, "buoi": "T2", "loai": loai, "chiTieu": cap, "diemSan": san, "phong": "P" + ma, "sucChuaPhong": 30}


def _nv(*ma, diem=None):
    return [{"clb": c, "thi": c in (diem or {}), "diem": (diem or {}).get(c), "huyChuong": None} for c in ma]


def test_duong_web_cung_stb_chi_cho_du_va_tuyen_chon(chay):
    """Vòng 1 rồi doi_clb dựng như web (`dungNguonVong2`): cùng học sinh (cùng STB), CLB giới hạn = chỗ dư, CLB tự do giữ nguyên,
    danh sách = danh sách doi_clb. Em chưa thi CLB tuyển chọn không vào; CLB đóng (chỗ dư 0) không có trong đầu vào."""
    hs = ["S%02d" % i for i in range(8)]
    d1 = {"dinhDang": 1, "buoi": ["T2"],
          "clb": [_clb("G1", 4), _clb("G2", 3), _clb("K", 2, "Tuyển chọn", 5), _clb("F", None, "Tự do")],
          "hocSinh": [{"ma": s, "hoTen": s, "lop": "10A", "nv": _nv("G1", "G2")} for s in hs]}
    r1 = chay.xep(d1, 11)
    assert r1["ok"], r1
    con_lai = {"G1": 0, "G2": 1, "K": 2}                # G1 đóng (còn người chờ), G2 dư 1, K dư 2
    d2 = copy.deepcopy(d1)
    d2["clb"] = [c for c in d2["clb"] if c["loai"] == "Tự do" or con_lai[c["ma"]] > 0]
    for c in d2["clb"]:
        if c["loai"] != "Tự do":
            c["chiTieu"] = con_lai[c["ma"]]
    xin = {"S00": _nv("K", "G2"), "S01": _nv("K", "G2", diem={"K": 7}), "S02": _nv("G2", "F"), "S03": _nv("G2")}
    for h in d2["hocSinh"]:
        h["nv"] = xin.get(h["ma"], [])
    r2 = chay.xep(d2, 11)
    assert r2["ok"], r2
    assert r2["data"]["stb"] == r1["data"]["stb"]                                # cùng bộ số bốc thăm
    duoc = {row[0]: row[2] for row in r2["data"]["rows"] if row[0] in xin}
    assert duoc["S01"] == "K"                                                    # đã thi, đạt sàn
    assert duoc["S00"] != "K"                                                    # chưa thi: không vào tuyển chọn
    assert sum(1 for c in duoc.values() if c == "G2") <= 1                       # chỉ 1 chỗ dư
    assert "G1" not in duoc.values()                                             # CLB đóng
