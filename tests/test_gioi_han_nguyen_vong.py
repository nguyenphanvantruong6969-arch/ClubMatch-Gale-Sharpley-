"""TL1-T1: tham số tuỳ chọn `gioi_han_nguyen_vong` của `run_rbda` / `verify_stability`.

Chỉ xét k nguyện vọng đầu của mỗi em. Mặc định None = như cũ (kết quả trùng khít).
Thứ tự ưu tiên của CLB KHÔNG đọc thứ hạng nguyện vọng nên không đổi theo k.
"""
import random

import pytest

import rbda_priority_pipeline as rp


def _bo(prefs, cap=1, n_clb=3):
    students = {s: {} for s in prefs}
    clubs = {"C%d" % i: {"capacity": cap, "reserve_capacity": 0} for i in range(1, n_clb + 1)}
    applicants = {c: [s for s, p in prefs.items() if c in p] for c in clubs}
    stb = {s: i for i, s in enumerate(prefs)}
    return students, clubs, {}, applicants, prefs, stb


def _chay(bo, **kw):
    s, c, sc, ap, pr, stb = bo
    return rp.run_rbda(s, c, sc, ap, pr, stb, lambda *_: False, **kw)


def test_k_cat_nguyen_vong_sau_k_va_em_khong_con_cho():
    # A (STB 0) thắng C1 và C2; B chỉ còn C3. Với k=1 B chỉ thử C1 → không có chỗ.
    bo = _bo({"A": ["C1", "C2"], "B": ["C1", "C2", "C3"]})
    assert _chay(bo).assignment == {"A": "C1", "B": "C2"}
    r = _chay(bo, gioi_han_nguyen_vong=1)
    assert r.assignment == {"A": "C1", "B": None}
    assert r.rank_in_student_pref == {"A": 1}


def test_k_lon_hon_do_dai_danh_sach_giong_mac_dinh():
    rng = random.Random(7)
    for _ in range(20):
        ten = ["S%d" % i for i in range(rng.randint(3, 12))]
        prefs = {s: rng.sample(["C1", "C2", "C3", "C4"], rng.randint(1, 4)) for s in ten}
        bo = _bo(prefs, cap=rng.randint(1, 3), n_clb=4)
        a, b = _chay(bo), _chay(bo, gioi_han_nguyen_vong=99)
        assert (a.assignment, a.rejection_log, a.base_rank) == (
            b.assignment, b.rejection_log, b.base_rank)


def test_none_va_khong_truyen_trung_khit():
    bo = _bo({"A": ["C1", "C2"], "B": ["C1", "C3"], "C": ["C1"]})
    a, b = _chay(bo), _chay(bo, gioi_han_nguyen_vong=None)
    assert (a.assignment, a.rejection_log, a.base_rank) == (
        b.assignment, b.rejection_log, b.base_rank)


def test_thu_tu_uu_tien_cua_clb_khong_doi_theo_k():
    bo = _bo({"A": ["C1", "C2"], "B": ["C2", "C1"], "C": ["C1"]})
    goc = _chay(bo).base_rank
    for k in (1, 2):
        assert _chay(bo, gioi_han_nguyen_vong=k).base_rank == goc


def test_khong_sua_danh_sach_nguyen_vong_cua_nguoi_goi():
    bo = _bo({"A": ["C1", "C2"], "B": ["C1", "C2", "C3"]})
    _chay(bo, gioi_han_nguyen_vong=1)
    assert bo[4] == {"A": ["C1", "C2"], "B": ["C1", "C2", "C3"]}


@pytest.mark.parametrize("xau", [0, -1, 1.5, "2", True])
def test_gia_tri_khong_hop_le_bi_tu_choi(xau):
    bo = _bo({"A": ["C1"]})
    with pytest.raises(ValueError):
        _chay(bo, gioi_han_nguyen_vong=xau)


def test_verify_stability_cung_k_thi_sach_khong_cung_k_thi_bao_cap_gia():
    rng = random.Random(3)
    for _ in range(25):
        ten = ["S%d" % i for i in range(rng.randint(4, 14))]
        prefs = {s: rng.sample(["C1", "C2", "C3", "C4"], rng.randint(1, 4)) for s in ten}
        bo = _bo(prefs, cap=rng.randint(1, 3), n_clb=4)
        k = rng.randint(1, 3)
        r = _chay(bo, gioi_han_nguyen_vong=k)
        assert rp.verify_stability(r, bo[1], prefs, lambda *_: False,
                                   gioi_han_nguyen_vong=k) == []
    # Đối chứng ngược: A thua B ở C1 (k=1), C2 còn trống mà A xếp C2 thứ hai.
    bo = _bo({"B": ["C1"], "A": ["C1", "C2"]})
    r = _chay(bo, gioi_han_nguyen_vong=1)
    assert r.assignment == {"B": "C1", "A": None}
    assert rp.verify_stability(r, bo[1], bo[4], lambda *_: False)
    assert rp.verify_stability(r, bo[1], bo[4], lambda *_: False,
                               gioi_han_nguyen_vong=1) == []
