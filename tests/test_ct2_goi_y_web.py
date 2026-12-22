# -*- coding: utf-8 -*-
"""CT2 (web): "Gợi ý chỉ tiêu" (`web/api/phan_bo/goi_y_chi_tieu.py`) xếp lại đúng động cơ web, chế độ huy chương. Dữ liệu MÔ PHỎNG."""
import copy
import importlib.util
import json
import os
import random
import sys

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THU_MUC = os.path.join(GOC, "web", "api", "phan_bo")
SEED = 7


@pytest.fixture(scope="module")
def ct2():
    sys.path.insert(0, THU_MUC)
    try:
        spec = importlib.util.spec_from_file_location("ct2_goi_y", os.path.join(THU_MUC, "goi_y_chi_tieu.py"))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        yield m
    finally:
        sys.path.remove(THU_MUC)


def _du_lieu(n=90):
    """Một trường nhỏ: hai buổi; mỗi buổi một CLB Tự do, một CLB Tuyển chọn đông, một CLB vắng."""
    r = random.Random(5)
    clb, hs = [], []
    for b, buoi in enumerate(("Thứ Hai", "Thứ Tư")):
        for i, (ten, loai, cho) in enumerate((("Tu do", "Tự do", None), ("Robot", "Tuyển chọn", 15), ("Nhac", "Giới hạn", 15),
                                              ("Co", "Giới hạn", 30), ("Ve", "Giới hạn", 25))):
            clb.append({"ma": "CLB%03d" % (b * 5 + i + 1), "ten": "%s %d" % (ten, b), "buoi": buoi, "loai": loai, "chiTieu": cho,
                        "diemSan": 5 if loai == "Tuyển chọn" else None, "phong": None, "sucChuaPhong": 40})
    for k in range(n):
        nv = []
        for b in range(2):
            thu_tu = sorted((1, 2, 3, 4), key=lambda i: r.random() / {1: 4, 2: 3, 3: .6, 4: 1}[i])[:3]
            for hang, i in enumerate(thu_tu):
                nv.append({"clb": "CLB%03d" % (b * 5 + i + 1), "thi": i == 1, "diem": round(r.uniform(2, 10), 1) if i == 1 else None,
                           "huyChuong": ("Vàng", "Bạc", "Đồng")[hang]})
        hs.append({"ma": "HS%05d" % (k + 1), "hoTen": "HS%05d" % (k + 1), "lop": "-", "nv": nv})
    return {"dinhDang": 1, "buoi": ["Thứ Hai", "Thứ Tư"], "clb": clb, "hocSinh": hs}


@pytest.fixture(scope="module")
def du_lieu():
    return _du_lieu()


@pytest.fixture(scope="module")
def goc(ct2, du_lieu):
    kq = ct2.chay.xep(copy.deepcopy(du_lieu), SEED)
    assert kq["ok"], kq["errors"]
    return kq["data"]


@pytest.fixture(scope="module")
def kq(ct2, du_lieu, goc):
    r = ct2.goi_y(copy.deepcopy(du_lieu), SEED, goc["goi_tu_kiem"]["ket_qua"])
    assert r["ok"], r["errors"]
    return r["data"]


def test_moc_trung_lan_xep_da_luu(ct2, du_lieu, kq, goc):
    assert kq["khop"] is True
    sai = [list(x) for x in goc["goi_tu_kiem"]["ket_qua"]]
    sai[0][2] = "CLB999"
    assert ct2.goi_y(copy.deepcopy(du_lieu), SEED, sai, [])["data"]["khop"] is False


def test_goi_an_danh_cho_cung_ket_qua(ct2, kq, goc):
    """Trang gửi gói ẩn danh đã lưu, không gửi dữ liệu gốc."""
    goi = goc["goi_tu_kiem"]
    r = ct2.goi_y(copy.deepcopy(goi["du_lieu"]), SEED, goi["ket_qua"])
    assert r["ok"], r["errors"]
    assert r["data"]["khop"] is True
    assert (r["data"]["buoc"], r["data"]["truoc"], r["data"]["sau"]) == (kq["buoc"], kq["truoc"], kq["sau"])


def test_giu_tong_cho_tung_buoi_va_khong_dung_clb_tu_do(kq):
    assert kq["buoc"], "bộ dữ liệu này phải có đề xuất"
    for buoi in ("Thứ Hai", "Thứ Tư"):
        ds = [c for c in kq["clb"] if c["buoi"] == buoi and not c["tu_do"]]
        assert sum(c["cho"] for c in ds) == sum(c["cho_moi"] for c in ds)
    assert all(c["cho"] == c["cho_moi"] for c in kq["clb"] if c["tu_do"])


def _thong_ke_doc_lap(du_lieu, rows):
    """Đếm lại không dùng mã của hàm: (vào nguyện vọng 1, không vào CLB nào trong danh sách)."""
    buoi = {c["ma"]: c["buoi"] for c in du_lieu["clb"]}
    nhan = {(r[0], buoi[r[2]]): r[2] for r in rows if r[2]}
    nv1 = ngoai = 0
    for h in du_lieu["hocSinh"]:
        for b in du_lieu["buoi"]:
            ds = [v["clb"] for v in h["nv"] if buoi[v["clb"]] == b]
            if ds:
                nv1 += nhan.get((h["ma"], b)) == ds[0]
                ngoai += nhan.get((h["ma"], b)) not in ds
    return nv1, ngoai


def test_sau_khi_doi_cho_trung_voi_xep_lai_tu_dau(ct2, du_lieu, kq, goc):
    """Xếp lại trên CSDL đã nạp sẵn = xếp mới hoàn toàn với số chỗ mới."""
    assert (kq["truoc"]["nv1"], kq["truoc"]["ngoai"]) == _thong_ke_doc_lap(du_lieu, goc["rows"])
    moi = copy.deepcopy(du_lieu)
    cho = {c["ma"]: c["cho_moi"] for c in kq["clb"] if not c["tu_do"]}
    for c in moi["clb"]:
        c["chiTieu"] = cho.get(c["ma"], c["chiTieu"])
    lai = ct2.chay.xep(moi, SEED)
    assert lai["ok"]
    assert (kq["sau"]["nv1"], kq["sau"]["ngoai"]) == _thong_ke_doc_lap(du_lieu, lai["data"]["rows"])


def test_cong_cac_buoc_ra_tong(kq):
    assert all(b["ket_qua"] for b in kq["buoc"])
    assert sum(b["ket_qua"]["nv1_doi"] for b in kq["buoc"]) == kq["sau"]["nv1"] - kq["truoc"]["nv1"]
    assert sum(b["ket_qua"]["ngoai_doi"] for b in kq["buoc"]) == kq["sau"]["ngoai"] - kq["truoc"]["ngoai"]


def test_chi_tiet_tung_buoc_khop_so_dem(kq):
    """Bảng đổi chỗ gộp của mỗi bước cộng lại đúng số lượt lên / xuống; ô «ngoài nguyện vọng» khớp trước và sau."""
    nv1, ngoai = kq["truoc"]["nv1"], kq["truoc"]["ngoai"]
    for b in kq["buoc"]:
        k = b["ket_qua"]
        dem = {h: sum(d["n"] for d in k["doi"] if d["huong"] == h) for h in ("vao", "len", "xuong", "ra")}
        assert (dem["vao"] + dem["len"], dem["xuong"] + dem["ra"]) == (k["so_len"], k["so_xuong"])
        assert k["ngoai_doi"] == dem["ra"] - dem["vao"]
        nv1, ngoai = nv1 + k["nv1_doi"], ngoai + k["ngoai_doi"]
        assert (k["nv1"], k["ngoai"]) == (nv1, ngoai)
        assert all((d["tu"] is None) == (d["huong"] == "vao") and (d["den"] is None) == (d["huong"] == "ra") for d in k["doi"])
    assert len(kq["o_ngoai"]) == kq["truoc"]["ngoai"] and kq["so_buoi"] == 2


def test_em_duoi_diem_san_khong_tinh_la_nhu_cau(ct2, du_lieu):
    """Mọi em thi Robot đều dưới sàn: thêm chỗ vô ích nên không được đề xuất thêm chỗ cho Robot."""
    d = copy.deepcopy(du_lieu)
    for h in d["hocSinh"]:
        for v in h["nv"]:
            if v["thi"]:
                v["diem"] = 1.0
    r = ct2.goi_y(d, SEED)
    assert r["ok"], r["errors"]
    robot = [c for c in r["data"]["clb"] if c["ten"].startswith("Robot")]
    assert all(c["nv1"] == 0 and c["chua_dap"] == 0 and c["khong_dat"] > 0 and c["cho_moi"] <= c["cho"] for c in robot)


def test_het_gio_van_co_ket_qua_cuoi(ct2, du_lieu, kq):
    """Quá hạn: bước giữa không có số riêng, nhưng tổng trước/sau vẫn đúng."""
    dong_ho = iter([0.0] + [1e6] * 100)
    r = ct2.goi_y(copy.deepcopy(du_lieu), SEED, dong_ho=lambda: next(dong_ho))["data"]
    assert len(r["buoc"]) >= 2 and all(b["ket_qua"] is None for b in r["buoc"])
    assert set(r["o_ngoai"]) <= {0, None}
    assert (r["truoc"], r["sau"], r["so_tot_hon"], r["so_kem_hon"]) == (kq["truoc"], kq["sau"], kq["so_tot_hon"], kq["so_kem_hon"])


def test_thu_mot_thay_doi(ct2, du_lieu):
    r = ct2.goi_y(copy.deepcopy(du_lieu), SEED, None, [{"tu": "CLB004", "den": "CLB003", "k": 2}])["data"]
    assert r["che_do"] == "tu_chon" and r["khop"] is None and len(r["buoc"]) == 1
    assert {c["ma"]: c["cho_moi"] - c["cho"] for c in r["clb"] if c["cho_moi"] != c["cho"]} == {"CLB004": -2, "CLB003": 2}


@pytest.mark.parametrize("buoc,ma", [
    ([{"tu": "CLB004", "den": "CLB008", "k": 1}], "ct1_khac_buoi"),
    ([{"tu": "CLB004", "den": "CLB003", "k": 30}], "ct1_cap_qua_thap"),
    ([{"tu": "CLB001", "den": "CLB003", "k": 1}], "ct1_clb_la"),
    ([{"tu": "CLB004", "den": "CLB003", "k": 0}], "ct1_buoc_khong_hop_le"),
    ("x", "ct1_buoc_khong_hop_le")])
def test_thay_doi_sai_bi_tu_choi(ct2, du_lieu, buoc, ma):
    r = ct2.goi_y(copy.deepcopy(du_lieu), SEED, None, buoc)
    assert not r["ok"] and r["errors"][0]["code"] == ma


@pytest.mark.parametrize("seed", [None, True, -1, "7", 2 ** 31])
def test_hat_giong_sai(ct2, du_lieu, seed):
    assert ct2.goi_y(du_lieu, seed)["errors"][0]["code"] == "dk_chot_seed_sai"


def test_phan_hoi_khong_co_ma_hoc_sinh_va_doi_duoc_ra_json(kq):
    assert "HS0" not in json.dumps(kq, ensure_ascii=False)


def test_ham_vercel_duoc_khai_bao_va_kiem_quyen_truoc():
    with open(os.path.join(GOC, "web", "vercel.json"), encoding="utf-8") as f:
        assert json.load(f)["functions"]["api/phan_bo/goi_y_chi_tieu.py"] == {"maxDuration": 60, "includeFiles": "api/**"}
    with open(os.path.join(THU_MUC, "goi_y_chi_tieu.py"), encoding="utf-8") as f:
        post = f.read().split("def do_POST")[1]
    assert post.index("xac_thuc_admin") < post.index("goi_y(body")
