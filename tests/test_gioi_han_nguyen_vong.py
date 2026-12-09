"""TL1-T1: tham số `gioi_han_nguyen_vong` của run_rbda (chỉ xét k nguyện vọng đầu)."""
import random

import pytest

from rbda_priority_pipeline import run_rbda, verify_stability

KHONG_DU_TRU = lambda sid, cid: False  # noqa: E731


def _bo_nho():
    students = {"s1": {}, "s2": {}, "s3": {}}
    clubs = {"A": {"capacity": 1, "reserve_capacity": 0},
             "B": {"capacity": 1, "reserve_capacity": 0}}
    applicants = {"A": ["s1", "s2"], "B": ["s2", "s3"]}
    preferences = {"s1": ["A"], "s2": ["A", "B"], "s3": ["B"]}
    stb = {"s1": 0, "s2": 1, "s3": 2}
    return students, clubs, {}, applicants, preferences, stb


def _chay(**kw):
    return run_rbda(*_bo_nho(), is_reserve_eligible_fn=KHONG_DU_TRU, **kw)


def test_mac_dinh_none_trung_khit_khong_truyen():
    a, b = _chay(), _chay(gioi_han_nguyen_vong=None)
    assert a.assignment == b.assignment and a.rounds_run == b.rounds_run
    assert a.rejection_log == b.rejection_log and a.rank_in_student_pref == b.rank_in_student_pref


def test_k_lon_hon_moi_danh_sach_thi_khong_doi_ket_qua():
    a, b = _chay(), _chay(gioi_han_nguyen_vong=10)
    assert a.assignment == b.assignment and a.rejection_log == b.rejection_log


def test_k_bang_1_chi_xet_nguyen_vong_dau():
    r = _chay(gioi_han_nguyen_vong=1)
    # s2 thua s1 ở A và KHÔNG được thử B (nguyện vọng 2) -> không xếp được.
    assert r.assignment == {"s1": "A", "s2": None, "s3": "B"}
    assert r.rounds_run == 1


def test_khong_sua_dau_vao_cua_nguoi_goi():
    sv = _bo_nho()
    truoc = {s: list(p) for s, p in sv[4].items()}
    run_rbda(*sv, is_reserve_eligible_fn=KHONG_DU_TRU, gioi_han_nguyen_vong=1)
    assert sv[4] == truoc


def test_bang_chay_voi_danh_sach_da_cat_tay_va_on_dinh_tren_danh_sach_cat():
    rng = random.Random(7)
    sids = ["s%02d" % i for i in range(60)]
    clubs = {c: {"capacity": 5, "reserve_capacity": 0} for c in "ABCDEFG"}
    prefs = {s: rng.sample(list(clubs), rng.randint(1, 6)) for s in sids}
    applicants = {c: [s for s in sids if c in prefs[s]] for c in clubs}
    stb = {s: i for i, s in enumerate(rng.sample(sids, len(sids)))}
    students = {s: {} for s in sids}
    for k in (1, 2, 3):
        cat = {s: p[:k] for s, p in prefs.items()}
        a = run_rbda(students, clubs, {}, applicants, prefs, stb, KHONG_DU_TRU,
                     gioi_han_nguyen_vong=k)
        b = run_rbda(students, clubs, {}, applicants, cat, stb, KHONG_DU_TRU)
        assert a.assignment == b.assignment and a.rejection_log == b.rejection_log
        assert verify_stability(a, clubs, cat, KHONG_DU_TRU) == []
        assert all(r <= k for r in a.rank_in_student_pref.values())


@pytest.mark.parametrize("k", [0, -1, 1.5, "2", True])
def test_k_khong_hop_le_thi_bao_loi(k):
    with pytest.raises(ValueError):
        _chay(gioi_han_nguyen_vong=k)
