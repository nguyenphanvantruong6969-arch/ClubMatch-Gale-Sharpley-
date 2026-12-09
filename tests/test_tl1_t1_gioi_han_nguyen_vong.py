"""TL1-T1 (ngoài sổ 33 mục): tham số tuỳ chọn `gioi_han_nguyen_vong` của run_rbda.

Mặc định None = như cũ (bất biến 1); số nguyên k = mỗi em chỉ được xét k nguyện vọng đầu.
"""
import random

import pytest

from rbda_priority_pipeline import generate_stb_lottery, run_rbda, verify_stability


def _du_lieu(n=40, so_clb=5, seed=7):
    rng = random.Random(seed)
    sids = [f"s{i}" for i in range(n)]
    cids = [f"c{j}" for j in range(so_clb)]
    students = {s: {} for s in sids}
    clubs = {c: {"capacity": 4, "reserve_capacity": 1} for c in cids}
    prefs = {s: rng.sample(cids, so_clb) for s in sids}
    apps = {c: [s for s in sids if c in prefs[s]] for c in cids}
    tested = {c: {s: float(rng.randint(0, 10)) for s in apps[c][::2]} for c in cids}
    stb = generate_stb_lottery(sids, seed=seed)
    return students, clubs, tested, apps, prefs, stb, (lambda sid, cid: int(sid[1:]) % 3 == 0)


def _chay(**kw):
    st, cl, te, ap, pr, stb, fn = _du_lieu()
    return run_rbda(st, cl, te, ap, pr, stb, fn, **kw), pr, cl, fn


def test_mac_dinh_trung_khit():
    cu, *_ = _chay()
    for k in (None,):
        moi, *_ = _chay(gioi_han_nguyen_vong=k)
        assert moi.assignment == cu.assignment
        assert moi.rejection_log == cu.rejection_log
        assert moi.rank_in_student_pref == cu.rank_in_student_pref


def test_k_bang_hoac_lon_hon_do_dai_danh_sach_giong_mac_dinh():
    cu, *_ = _chay()
    for k in (5, 6, 100):
        moi, *_ = _chay(gioi_han_nguyen_vong=k)
        assert moi.assignment == cu.assignment


def test_k_chi_xet_k_nguyen_vong_dau():
    for k in (1, 2, 3):
        kq, pr, cl, fn = _chay(gioi_han_nguyen_vong=k)
        for sid, cid in kq.assignment.items():
            if cid is not None:
                assert cid in pr[sid][:k]
                assert kq.rank_in_student_pref[sid] <= k
        cat = {s: p[:k] for s, p in pr.items()}
        assert verify_stability(kq, cl, cat, fn) is not None  # ổn định trên danh sách đã cắt


def test_k_bang_0_khong_ai_duoc_xep():
    kq, *_ = _chay(gioi_han_nguyen_vong=0)
    assert all(c is None for c in kq.assignment.values())


def test_khong_sua_danh_sach_nguyen_vong_cua_nguoi_goi():
    st, cl, te, ap, pr, stb, fn = _du_lieu()
    truoc = {s: list(p) for s, p in pr.items()}
    run_rbda(st, cl, te, ap, pr, stb, fn, gioi_han_nguyen_vong=2)
    assert pr == truoc


@pytest.mark.parametrize("xau", [-1, 1.5, "2", True])
def test_gia_tri_khong_hop_le_bi_tu_choi(xau):
    with pytest.raises(ValueError):
        _chay(gioi_han_nguyen_vong=xau)
