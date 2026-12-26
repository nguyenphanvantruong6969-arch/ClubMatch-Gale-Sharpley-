"""AV1: bảng theo dõi OWASP ASVS 5.0 phải đủ 345 yêu cầu, và không có dòng nào ghi "đạt" mà thiếu bằng chứng."""

import collections
import csv
import os

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRANG_THAI = {"chua_soat", "dat", "mot_phan", "chua_dat", "nha_cung_cap", "khong_ap_dung", "ngoai_le"}


def _bang():
    with open(os.path.join(GOC, "docs", "bao_mat", "ASVS_5_0.csv"), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def test_du_345_yeu_cau_dung_muc():
    b = _bang()
    assert len({r["ma"] for r in b}) == len(b) == 345
    assert collections.Counter(r["muc"] for r in b) == {"1": 70, "2": 183, "3": 92}


def test_trang_thai_hop_le_va_co_can_cu():
    for r in _bang():
        assert r["trang_thai"] in TRANG_THAI, r["ma"]
        if r["trang_thai"] in {"dat", "mot_phan", "nha_cung_cap"}:
            assert r["bang_chung"].strip(), f"{r['ma']}: thiếu bằng chứng"
        if r["trang_thai"] in {"khong_ap_dung", "ngoai_le", "mot_phan", "chua_dat"}:
            assert r["ghi_chu"].strip(), f"{r['ma']}: thiếu lý do"


def test_tep_bang_chung_co_that():
    """Bằng chứng cách nhau bằng dấu chấm phẩy; mục không phải https:// là tệp trong kho (có thể kèm :dòng)."""
    for r in _bang():
        for m in filter(None, (x.strip() for x in r["bang_chung"].split(";"))):
            if not m.startswith("https://"):
                assert os.path.exists(os.path.join(GOC, m.split(":")[0])), f"{r['ma']}: {m}"


def test_moi_dong_du_cot():
    """Ghi chú có dấu phẩy mà thiếu ngoặc kép thì dòng bị lệch cột."""
    with open(os.path.join(GOC, "docs", "bao_mat", "ASVS_5_0.csv"), encoding="utf-8", newline="") as f:
        hang = list(csv.reader(f))
    assert [h[0] for h in hang if len(h) != len(hang[0])] == []
