"""TL1-T2: tuỳ chọn `uu_tien_nv1` của run_rbda (bằng điểm thi thì nguyện vọng 1 đứng trước)."""
import pytest

import rbda_priority_pipeline as rp

CLUBS = {"A": {"capacity": 1, "reserve_capacity": 0}}


def _chay(prefs, diem, stb, **kw):
    sv = {s: {} for s in prefs}
    app = {"A": [s for s in prefs if "A" in prefs[s]]}
    return rp.run_rbda(sv, CLUBS, {"A": diem}, app, prefs, stb, lambda s, c: False, **kw)


def test_mac_dinh_tat_ket_qua_khong_doi():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    stb = {"X": 2, "Y": 1}
    r = _chay(prefs, {"X": 5.0, "Y": 5.0}, stb)
    assert r.assignment["Y"] == "A"           # Y bốc thăm nhỏ hơn


def test_bang_diem_nv1_thang_so_boc_tham():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    stb = {"X": 2, "Y": 1}
    r = _chay(prefs, {"X": 5.0, "Y": 5.0}, stb, uu_tien_nv1=True)
    assert r.assignment["X"] == "A"


def test_khac_diem_thi_khong_bi_dao():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    r = _chay(prefs, {"X": 4.0, "Y": 5.0}, {"X": 1, "Y": 2}, uu_tien_nv1=True)
    assert r.assignment["Y"] == "A"           # điểm cao hơn vẫn thắng


def test_tang_hai_khong_diem_giu_nguyen():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    r = _chay(prefs, {}, {"X": 2, "Y": 1}, uu_tien_nv1=True)
    assert r.assignment["Y"] == "A"           # không điểm thi -> chỉ bốc thăm


def test_tang_1_van_truoc_tang_2():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    r = _chay(prefs, {"Y": 1.0}, {"X": 1, "Y": 2}, uu_tien_nv1=True)
    assert r.assignment["Y"] == "A"


def test_hai_nv1_hoac_hai_khong_nv1_giu_thu_tu_boc_tham():
    r = _chay({"X": ["A"], "Y": ["A"]}, {"X": 5.0, "Y": 5.0}, {"X": 2, "Y": 1}, uu_tien_nv1=True)
    assert r.assignment["Y"] == "A"
    r = _chay({"X": ["B", "A"], "Y": ["B", "A"]}, {"X": 5.0, "Y": 5.0}, {"X": 2, "Y": 1}, uu_tien_nv1=True)
    assert r.assignment["Y"] == "A" or r.assignment["Y"] is None


def test_ton_trong_tier_rank():
    prefs = {"X": ["A"], "Y": ["B", "A"]}
    r = _chay(prefs, {"X": 5.0, "Y": 5.0}, {"X": 2, "Y": 1}, uu_tien_nv1=True,
              tier_rank={"X": 1, "Y": 0})
    assert r.assignment["Y"] == "A"           # nhóm tốt hơn đứng trước NV1


def test_khong_ghep_voi_wharton():
    with pytest.raises(ValueError):
        _chay({"X": ["A"]}, {"X": 5.0}, {"X": 1}, uu_tien_nv1=True, diem_wharton={"A": {"X": 1}})


def test_thu_tu_tren_nhieu_em_va_on_dinh():
    club = "A"
    prefs = {"P": ["A"], "Q": ["B", "A"], "R": ["A"], "S": ["C", "A"]}
    stb = {"P": 4, "Q": 1, "R": 3, "S": 2}
    base = rp.compute_club_priority(club, list(prefs), {s: 5.0 for s in prefs}, stb)
    assert base == ["Q", "S", "R", "P"]
    ra = rp.sap_lai_theo_nv1(club, base, prefs, {s: 5.0 for s in prefs})
    assert ra == ["R", "P", "Q", "S"]
