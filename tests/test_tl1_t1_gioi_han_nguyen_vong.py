"""TL1-T1: tham số `gioi_han_nguyen_vong` của `run_rbda` (chỉ xét k nguyện vọng đầu)."""
import copy

import pytest

import rbda_priority_pipeline as rp


def _du_lieu():
    clubs = {"A": {"capacity": 1, "reserve_capacity": 0},
             "B": {"capacity": 1, "reserve_capacity": 0},
             "C": {"capacity": 5, "reserve_capacity": 0}}
    prefs = {s: ["A", "B", "C"] for s in ("s1", "s2", "s3")}
    students = {s: {} for s in prefs}
    tested = {c: {} for c in clubs}
    applicants = {c: list(prefs) for c in clubs}
    stb = {"s1": 0, "s2": 1, "s3": 2}
    return students, clubs, tested, applicants, prefs, stb


def _chay(**kw):
    students, clubs, tested, applicants, prefs, stb = _du_lieu()
    return rp.run_rbda(students, clubs, tested, applicants, prefs, stb,
                       lambda s, c: False, **kw)


def test_mac_dinh_none_giong_khong_truyen():
    a, b = _chay(), _chay(gioi_han_nguyen_vong=None)
    assert a.assignment == b.assignment
    assert a.rejection_log == b.rejection_log
    assert a.rank_in_student_pref == b.rank_in_student_pref
    assert a.rounds_run == b.rounds_run


def test_k_lon_hon_hoac_bang_do_dai_giong_khong_gioi_han():
    goc = _chay()
    for k in (3, 4, 100):
        kq = _chay(gioi_han_nguyen_vong=k)
        assert kq.assignment == goc.assignment
        assert kq.rejection_log == goc.rejection_log


def test_k_bang_2_em_thua_hai_nguyen_vong_dau_khong_duoc_xet_nguyen_vong_3():
    goc = _chay()
    assert goc.assignment["s3"] == "C"
    kq = _chay(gioi_han_nguyen_vong=2)
    assert kq.assignment == {"s1": "A", "s2": "B", "s3": None}


def test_k_bang_1_chi_xet_nguyen_vong_dau():
    kq = _chay(gioi_han_nguyen_vong=1)
    assert kq.assignment == {"s1": "A", "s2": None, "s3": None}


def test_khong_sua_preferences_cua_nguoi_goi():
    students, clubs, tested, applicants, prefs, stb = _du_lieu()
    truoc = copy.deepcopy(prefs)
    rp.run_rbda(students, clubs, tested, applicants, prefs, stb,
                lambda s, c: False, gioi_han_nguyen_vong=1)
    assert prefs == truoc


def test_verify_stability_voi_danh_sach_da_cat_ngan():
    students, clubs, tested, applicants, prefs, stb = _du_lieu()
    kq = rp.run_rbda(students, clubs, tested, applicants, prefs, stb,
                     lambda s, c: False, gioi_han_nguyen_vong=2)
    cat = {s: p[:2] for s, p in prefs.items()}
    assert not rp.verify_stability(kq, clubs, cat, lambda s, c: False)


@pytest.mark.parametrize("sai", [0, -1, 1.5, "2", True])
def test_gia_tri_khong_hop_le_bi_tu_choi(sai):
    with pytest.raises(ValueError):
        _chay(gioi_han_nguyen_vong=sai)
