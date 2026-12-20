"""LT3: trình đọc bản xuất nghiên cứu (du_lieu_test/nghien_cuu/doc_ban_xuat.py). Dữ liệu MÔ PHỎNG."""
import csv
import importlib.util
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("doc_ban_xuat", os.path.join(ROOT, "du_lieu_test", "nghien_cuu", "doc_ban_xuat.py"))
dbx = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dbx)

MAU = {
    "phien_ban": 1, "tao_luc": "2026-12-20T00:00:00Z", "nguong_nhom": 5,
    "hoc_ky": {"giai_doan": "PUBLISHED", "so_hoc_sinh_nop_phieu": 2, "co_ket_qua": True},
    "clb": [{"nhan": "CLB Lon", "buoi": "Thu hai"}, {"nhan": "nhom_nho", "buoi": "Thu hai"}],
    "nguyen_vong": [{"hs": "0123456789abcdef", "buoi": "Thu hai", "nv": 1, "clb": "CLB Lon"}],
    "ket_qua": [{"hs": "0123456789abcdef", "buoi": "Thu hai", "clb": "CLB Lon", "nv": 1, "tang": "T1", "vong": 1, "so_boc_tham": 7}],
    "khao_sat": [], "phan_hoi": None, "khieu_nai": {},
}


def test_doc_va_ghi_csv(tmp_path):
    tep = tmp_path / "x.json"
    tep.write_text(json.dumps(MAU), encoding="utf-8")
    assert dbx.main(["x", str(tep), str(tmp_path / "ra")]) == 0
    with open(tmp_path / "ra" / "ket_qua.csv", encoding="utf-8") as f:
        dong = list(csv.DictReader(f))
    assert dong == [{"hs": "0123456789abcdef", "buoi": "Thu hai", "clb": "CLB Lon", "nv": "1", "tang": "T1", "vong": "1", "so_boc_tham": "7"}]
    assert json.loads((tmp_path / "ra" / "tong_hop.json").read_text(encoding="utf-8"))["nguong_nhom"] == 5


def test_tu_choi_tep_co_dinh_danh():
    co_ten = json.loads(json.dumps(MAU))
    co_ten["ket_qua"][0]["ten"] = "Nguyen Van A"
    assert dbx.kiem(co_ten) == "cot_la_trong_ket_qua"
    id_that = json.loads(json.dumps(MAU))
    id_that["nguyen_vong"][0]["hs"] = "00000000-0000-0000-0000-000000000001"
    assert dbx.kiem(id_that) == "dinh_danh_khong_phai_bam"
    assert dbx.kiem({"x": 1}) == "khong_phai_ban_xuat_nghien_cuu_v1"
    assert dbx.kiem(MAU) is None
