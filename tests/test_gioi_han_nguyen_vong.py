"""TL1-T1: tham số `gioi_han_nguyen_vong` của run_rbda (chỉ xét k nguyện vọng đầu)."""
import copy

import pytest

from rbda_priority_pipeline import run_rbda, verify_stability


def _du_lieu():
    students = {s: {"stb": i} for i, s in enumerate(["a", "b", "c", "d"])}
    clubs = {
        "X": {"capacity": 1, "reserve_capacity": 0},
        "Y": {"capacity": 1, "reserve_capacity": 0},
        "Z": {"capacity": 2, "reserve_capacity": 0},
    }
    prefs = {
        "a": ["X", "Y", "Z"],
        "b": ["X", "Y", "Z"],
        "c": ["X", "Y", "Z"],
        "d": ["X", "Y", "Z"],
    }
    applicants = {c: list(students) for c in clubs}
    lottery = {s: i for i, s in enumerate(students)}
    return dict(
        students=students, clubs=clubs, tested_scores={}, applicants=applicants,
        preferences=prefs, stb_lottery=lottery,
        is_reserve_eligible_fn=lambda sid, cid: False,
    )


def test_mac_dinh_none_trung_khit_khong_truyen():
    assert run_rbda(**_du_lieu()).assignment == \
        run_rbda(**_du_lieu(), gioi_han_nguyen_vong=None).assignment


def test_k_lon_hon_do_dai_khong_doi_ket_qua():
    goc = run_rbda(**_du_lieu())
    kq = run_rbda(**_du_lieu(), gioi_han_nguyen_vong=99)
    assert kq.assignment == goc.assignment
    assert kq.rejection_log == goc.rejection_log


def test_k_cat_nguyen_vong_tu_k_tro_di():
    kq = run_rbda(**_du_lieu(), gioi_han_nguyen_vong=1)
    # chỉ xét X: một em có chỗ, ba em còn lại không được xếp
    assert sum(v == "X" for v in kq.assignment.values()) == 1
    assert sum(v is None for v in kq.assignment.values()) == 3
    kq2 = run_rbda(**_du_lieu(), gioi_han_nguyen_vong=2)
    assert all(v in ("X", "Y", None) for v in kq2.assignment.values())
    assert sum(v is None for v in kq2.assignment.values()) == 2


def test_k_bang_0_khong_ai_duoc_xep():
    kq = run_rbda(**_du_lieu(), gioi_han_nguyen_vong=0)
    assert all(v is None for v in kq.assignment.values())


def test_khong_sua_preferences_cua_nguoi_goi():
    d = _du_lieu()
    truoc = copy.deepcopy(d["preferences"])
    run_rbda(**d, gioi_han_nguyen_vong=1)
    assert d["preferences"] == truoc


def test_on_dinh_voi_danh_sach_da_cat():
    d = _du_lieu()
    k = 2
    kq = run_rbda(**d, gioi_han_nguyen_vong=k)
    cat = {s: p[:k] for s, p in d["preferences"].items()}
    assert verify_stability(kq, d["clubs"], cat, d["is_reserve_eligible_fn"]) == []


@pytest.mark.parametrize("xau", [-1, 1.5, "2", True])
def test_gia_tri_sai_bi_tu_choi(xau):
    with pytest.raises(ValueError):
        run_rbda(**_du_lieu(), gioi_han_nguyen_vong=xau)
