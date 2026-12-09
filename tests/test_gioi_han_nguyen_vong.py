"""TL1-T1: tham số `gioi_han_nguyen_vong` của run_rbda (chỉ xét k nguyện vọng đầu)."""
import copy

import pytest

import rbda_priority_pipeline as rp


def _bo():
    students = {s: {} for s in ("s1", "s2", "s3")}
    clubs = {"A": {"capacity": 1, "reserve_capacity": 0},
             "B": {"capacity": 1, "reserve_capacity": 0},
             "C": {"capacity": 1, "reserve_capacity": 0}}
    prefs = {"s1": ["A", "B", "C"], "s2": ["A", "B", "C"], "s3": ["A", "B", "C"]}
    app = {c: list(students) for c in clubs}
    stb = {"s1": 1, "s2": 2, "s3": 3}
    return students, clubs, {}, app, prefs, stb, lambda s, c: False


def _chay(**kw):
    return rp.run_rbda(*_bo(), **kw)


def test_none_va_k_du_lon_trung_khit_ban_cu():
    goc = _chay()
    assert _chay(gioi_han_nguyen_vong=None).assignment == goc.assignment
    assert _chay(gioi_han_nguyen_vong=3).assignment == goc.assignment
    assert _chay(gioi_han_nguyen_vong=99).assignment == goc.assignment


def test_k_cat_nguyen_vong_em_het_k_thi_khong_xep():
    goc = _chay().assignment
    assert sorted(v for v in goc.values()) == ["A", "B", "C"]
    kq = _chay(gioi_han_nguyen_vong=1)
    # chỉ còn nguyện vọng 1 (A): một em được A, hai em còn lại không xếp
    assert sorted(v for v in kq.assignment.values() if v) == ["A"]
    assert list(kq.assignment.values()).count(None) == 2
    kq2 = _chay(gioi_han_nguyen_vong=2)
    assert sorted(v for v in kq2.assignment.values() if v) == ["A", "B"]
    assert all(r <= 2 for r in kq2.rank_in_student_pref.values())


def test_khong_sua_preferences_cua_nguoi_goi():
    bo = list(_bo())
    truoc = copy.deepcopy(bo[4])
    rp.run_rbda(*bo, gioi_han_nguyen_vong=1)
    assert bo[4] == truoc


@pytest.mark.parametrize("xau", [0, -1, 1.5, "2", True])
def test_gia_tri_sai_bi_tu_choi(xau):
    with pytest.raises(ValueError):
        _chay(gioi_han_nguyen_vong=xau)


def test_on_dinh_voi_danh_sach_da_cat():
    bo = list(_bo())
    kq = rp.run_rbda(*bo, gioi_han_nguyen_vong=2)
    cat = {s: p[:2] for s, p in bo[4].items()}
    assert rp.verify_stability(kq, bo[1], cat, bo[6]) == []
