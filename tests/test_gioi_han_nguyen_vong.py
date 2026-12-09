"""TL1-T1: tham số tuỳ chọn `gioi_han_nguyen_vong` của `run_rbda` (chỉ xét k nguyện vọng đầu)."""
import inspect

import pytest

from rbda_priority_pipeline import cat_nguyen_vong, run_rbda, verify_stability


def _du_lieu():
    # A, B, C mỗi CLB 1 chỗ. s1 > s2 > s3 ở mọi CLB (bốc thăm 0,1,2).
    students = {"s1": {}, "s2": {}, "s3": {}}
    clubs = {c: {"capacity": 1, "reserve_capacity": 0} for c in "ABC"}
    prefs = {"s1": ["A", "B", "C"], "s2": ["A", "B", "C"], "s3": ["A", "B", "C"]}
    applicants = {c: list(students) for c in clubs}
    stb = {"s1": 0, "s2": 1, "s3": 2}
    return students, clubs, {}, applicants, prefs, stb, (lambda sid, cid: False)


def test_mac_dinh_none_trung_khit_voi_khong_truyen():
    a = run_rbda(*_du_lieu())
    b = run_rbda(*_du_lieu(), gioi_han_nguyen_vong=None)
    assert a.assignment == b.assignment == {"s1": "A", "s2": "B", "s3": "C"}
    assert a.rounds_run == b.rounds_run
    assert a.rejection_log == b.rejection_log


def test_tham_so_mac_dinh_la_none():
    p = inspect.signature(run_rbda).parameters["gioi_han_nguyen_vong"]
    assert p.default is None


def test_k_lon_hon_do_dai_danh_sach_khong_doi_ket_qua():
    assert run_rbda(*_du_lieu(), gioi_han_nguyen_vong=10).assignment == \
        run_rbda(*_du_lieu()).assignment


def test_k_2_em_het_nguyen_vong_trong_k_thi_khong_xep():
    # k=2: s3 chỉ xét A, B (đều đã đủ người) -> không xếp, dù C còn trống.
    r = run_rbda(*_du_lieu(), gioi_han_nguyen_vong=2)
    assert r.assignment == {"s1": "A", "s2": "B", "s3": None}


def test_k_1_moi_em_chi_xet_nguyen_vong_dau():
    r = run_rbda(*_du_lieu(), gioi_han_nguyen_vong=1)
    assert r.assignment == {"s1": "A", "s2": None, "s3": None}
    assert r.rounds_run == 1


def test_khong_sua_danh_sach_nguyen_vong_cua_nguoi_goi():
    args = _du_lieu()
    run_rbda(*args, gioi_han_nguyen_vong=1)
    assert args[4]["s1"] == ["A", "B", "C"]


def test_thu_hang_nguyen_vong_giu_nguyen_khi_cat():
    r = run_rbda(*_du_lieu(), gioi_han_nguyen_vong=2)
    assert r.rank_in_student_pref == {"s1": 1, "s2": 2}


def test_thu_tu_uu_tien_clb_khong_phu_thuoc_k():
    a = run_rbda(*_du_lieu())
    b = run_rbda(*_du_lieu(), gioi_han_nguyen_vong=1)
    assert a.base_rank == b.base_rank


@pytest.mark.parametrize("k", [0, -1, 1.5, "2", True])
def test_k_khong_hop_le_bi_tu_choi(k):
    with pytest.raises(ValueError, match="gioi_han_nguyen_vong"):
        run_rbda(*_du_lieu(), gioi_han_nguyen_vong=k)


def test_verify_stability_cung_k_khong_bao_cap_pha_vo_gia():
    args = _du_lieu()
    r = run_rbda(*args, gioi_han_nguyen_vong=2)
    clubs, prefs, fn = args[1], args[4], args[6]
    # Cùng k: ổn định. Khác k: s3 "thích" C hơn việc chưa có chỗ và C còn trống -> cặp giả.
    assert verify_stability(r, clubs, prefs, fn, gioi_han_nguyen_vong=2) == []
    assert verify_stability(r, clubs, prefs, fn) != []


def test_cat_nguyen_vong_none_tra_nguyen_doi_tuong():
    p = {"s": ["A", "B"]}
    assert cat_nguyen_vong(p) is p
    assert cat_nguyen_vong(p, 1) == {"s": ["A"]}
