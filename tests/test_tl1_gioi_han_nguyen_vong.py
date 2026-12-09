"""TL1-T1: tham số `gioi_han_nguyen_vong` của `run_rbda` (chỉ xét k nguyện vọng đầu).

Dữ liệu dưới đây là dữ liệu MÔ PHỎNG, không phải khảo sát thật.
"""

import inspect
import random

import pytest

import rbda_priority_pipeline as rp


def _du_lieu(n_hs=40, n_clb=5, cap=6, do_dai=5, seed=0):
    rng = random.Random(seed)
    cids = [f"C{i}" for i in range(n_clb)]
    sids = [f"S{i:03d}" for i in range(n_hs)]
    prefs = {s: rng.sample(cids, do_dai) for s in sids}
    stb = {s: i for i, s in enumerate(rng.sample(sids, len(sids)))}
    students = {s: {"stb": stb[s], "reserve_group": None} for s in sids}
    clubs = {c: {"capacity": cap, "reserve_capacity": 0} for c in cids}
    apps = {c: [s for s in sids if c in prefs[s]] for c in cids}
    diem = {c: {} for c in cids}
    return students, clubs, diem, apps, prefs, stb


def _chay(prefs_goc=None, **kw):
    students, clubs, diem, apps, prefs, stb = _du_lieu()
    if prefs_goc is not None:
        prefs = prefs_goc
    return rp.run_rbda(students, clubs, diem, apps, prefs, stb,
                       lambda s, c: False, **kw), prefs, clubs


def test_mac_dinh_none_trung_khit_cu():
    a, _, _ = _chay()
    b, _, _ = _chay(gioi_han_nguyen_vong=None)
    assert a.assignment == b.assignment
    assert a.rejection_log == b.rejection_log
    assert a.rounds_run == b.rounds_run


def test_k_bang_do_dai_dai_nhat_giong_khong_gioi_han():
    a, _, _ = _chay()
    b, _, _ = _chay(gioi_han_nguyen_vong=5)
    c, _, _ = _chay(gioi_han_nguyen_vong=99)
    assert a.assignment == b.assignment == c.assignment


@pytest.mark.parametrize("k", [1, 2, 3])
def test_chi_xep_vao_k_nguyen_vong_dau(k):
    kq, prefs, clubs = _chay(gioi_han_nguyen_vong=k)
    for sid, cid in kq.assignment.items():
        if cid is not None:
            assert prefs[sid].index(cid) < k
            assert kq.rank_in_student_pref[sid] <= k


def test_k_nho_khong_them_nguoi_duoc_xep():
    day_du, _, _ = _chay()
    cat, _, _ = _chay(gioi_han_nguyen_vong=1)
    xep = lambda r: sum(v is not None for v in r.assignment.values())
    assert xep(cat) <= xep(day_du)


def test_ket_qua_on_dinh_tren_danh_sach_da_cat():
    k = 2
    kq, prefs, clubs = _chay(gioi_han_nguyen_vong=k)
    cat = rp.cat_nguyen_vong(prefs, k)
    assert rp.verify_stability(kq, clubs, cat, lambda s, c: False) == []


def test_khong_sua_dau_vao():
    students, clubs, diem, apps, prefs, stb = _du_lieu()
    goc = {s: list(p) for s, p in prefs.items()}
    rp.run_rbda(students, clubs, diem, apps, prefs, stb, lambda s, c: False,
                gioi_han_nguyen_vong=2)
    assert prefs == goc


@pytest.mark.parametrize("k", [0, -1, 1.5, "3", True])
def test_k_khong_hop_le_bi_tu_choi(k):
    with pytest.raises(ValueError):
        _chay(gioi_han_nguyen_vong=k)


def test_mac_dinh_trong_chu_ky_la_none():
    p = inspect.signature(rp.run_rbda).parameters["gioi_han_nguyen_vong"]
    assert p.default is None
