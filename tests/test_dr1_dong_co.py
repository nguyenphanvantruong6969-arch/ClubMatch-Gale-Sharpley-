# -*- coding: utf-8 -*-
"""DR1 (web): chỗ giữ từ nhóm dự trữ đi tới động cơ FA-DAA.

`web/tests/fixtures/dr1_giu_cho.json` do bộ dựng TypeScript sinh ra (`web/tests/dr1_giu_cho.test.ts` khẳng định trùng khớp),
ở đây đưa thẳng vào `web/api/phan_bo/chay.py`. Kịch bản với hạt giống 7:
  * CLB002 Robot: 2 chỗ, HS01..HS04 chọn đầu tiên. Không giữ chỗ thì HS02 và HS03 thua bốc thăm. Giữ cho HS02 và HS07
    (HS07 không chọn Robot, chỗ của HS07 về người khác).
  * CLB003 Toán: 1 chỗ, điểm sàn 5. HS05 (3 điểm) được giữ chỗ vẫn không vào; HS06 (8 điểm) vào.
Dữ liệu MÔ PHỎNG.
"""
import copy
import importlib.util
import json
import os

import pytest

import dk2_so_nhap

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = 7


def _nap(ten, *duong):
    spec = importlib.util.spec_from_file_location(ten, os.path.join(GOC, *duong))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


chay = _nap("dr1_chay", "web", "api", "phan_bo", "chay.py")
tu_kiem = _nap("dr1_tu_kiem", "scripts", "tu_kiem_ket_qua.py")


@pytest.fixture(scope="module")
def du_lieu():
    with open(os.path.join(GOC, "web", "tests", "fixtures", "dr1_giu_cho.json"), encoding="utf-8") as f:
        return json.load(f)


def _khong_giu(d):
    return {k: v for k, v in d.items() if k != "giuCho"}


def _xep(d):
    kq = chay.xep(d, SEED)
    assert kq["ok"], kq["errors"]
    return kq["data"]


def _clb(data):
    return {r[0]: r[2] for r in data["rows"]}


def test_em_duoc_giu_cho_vao_du_thua_boc_tham(du_lieu):
    khong = _clb(_xep(_khong_giu(du_lieu)))
    assert khong["HS02"] == "CLB001" and khong["HS03"] == "CLB001"      # thua bốc thăm khi không giữ chỗ
    co = _clb(_xep(du_lieu))
    assert co["HS02"] == "CLB002"
    assert sum(1 for c in co.values() if c == "CLB002") == 2            # chỗ của HS07 không bỏ trống
    assert co["HS07"] == "CLB001"                                       # không chọn thì không bị xếp vào


def test_duoi_diem_san_van_khong_vao(du_lieu):
    co = _clb(_xep(du_lieu))
    assert co["HS05"] == "CLB001" and co["HS06"] == "CLB003"


def test_nhieu_thanh_vien_hon_cho_nhung_so_chon_khong_vuot_thi_van_xep(du_lieu):
    d = copy.deepcopy(du_lieu)
    d["giuCho"] = [{"clb": "CLB002", "hs": "HS%02d" % i} for i in (2, 3, 5, 6, 7)]     # 5 thành viên, 2 người chọn, 2 chỗ
    co = _clb(_xep(d))
    assert co["HS02"] == "CLB002" and co["HS03"] == "CLB002"


def test_so_nguoi_chon_duoc_giu_vuot_cho_thi_dong_co_dung(du_lieu):
    """Động cơ kiosk chặn, không tự chọn ai bị bỏ (FA-DAA `fa_giu_cho_vuot_suc_chua`)."""
    d = copy.deepcopy(du_lieu)
    d["giuCho"] = [{"clb": "CLB002", "hs": "HS%02d" % i} for i in (1, 2, 3)]
    kq = chay.xep(d, SEED)
    assert not kq["ok"]
    loi = [e for e in kq["errors"] if e["code"] == "fa_giu_cho_vuot_suc_chua"]
    assert loi and loi[0]["params"] == {"club_id": "CLB002", "n": 3, "suc_chua": 2}


@pytest.mark.parametrize("sai", [{"clb": "CLB999", "hs": "HS01"}, {"clb": "CLB002", "hs": "HS99"}, {"clb": "", "hs": ""}, "x"])
def test_ma_la_khong_bi_bo_im_lang(du_lieu, sai):
    d = copy.deepcopy(du_lieu)
    d["giuCho"] = d["giuCho"] + [sai]
    with pytest.raises(dk2_so_nhap.LoiBanMau):
        dk2_so_nhap.tu_ban_mau(d)
    assert chay.xep(d, SEED)["errors"][0]["code"] == "dk_khong_xuat_duoc"


def test_giu_cho_khong_phai_danh_sach_bi_tu_choi(du_lieu):
    with pytest.raises(dk2_so_nhap.LoiBanMau):
        dk2_so_nhap.tu_ban_mau({**du_lieu, "giuCho": {"CLB002": "HS01"}})


def test_so_nhap_co_sheet_giu_cho_chi_khi_co_du_lieu(du_lieu, tmp_path):
    import openpyxl

    for ten, d, mong in (("co", du_lieu, True), ("khong", _khong_giu(du_lieu), False), ("rong", {**du_lieu, "giuCho": []}, False)):
        p = str(tmp_path / (ten + ".xlsx"))
        dk2_so_nhap.ghi_tu_ban_mau(d, p)
        wb = openpyxl.load_workbook(p, read_only=True)
        assert ("Giữ chỗ" in wb.sheetnames) is mong, ten
        if mong:
            assert [tuple(r) for r in wb["Giữ chỗ"].iter_rows(min_row=2, values_only=True)] == [
                ("CLB002", "HS02"), ("CLB002", "HS07"), ("CLB003", "HS05")]
        wb.close()


def test_goi_tu_kiem_giu_cho_an_danh_va_chay_lai_duoc(du_lieu):
    d = copy.deepcopy(du_lieu)
    doi = {"HS%02d" % i: "MA-THAT-%02d" % i for i in range(1, 8)}
    for h in d["hocSinh"]:
        h["ma"] = doi[h["ma"]]
    d["giuCho"] = [{"clb": g["clb"], "hs": doi[g["hs"]]} for g in d["giuCho"]]
    data = _xep(d)
    goi = data["goi_tu_kiem"]
    assert "MA-THAT" not in json.dumps(goi)
    assert goi["du_lieu"]["giuCho"] == [{"clb": "CLB002", "hs": "HS00002"}, {"clb": "CLB002", "hs": "HS00007"},
                                        {"clb": "CLB003", "hs": "HS00005"}]
    ket = tu_kiem.kiem({**goi, "hat_giong": SEED}, dong_co=chay)
    assert [(b, dat) for b, dat, _ in ket if b != "cam_ket"] == [("chay_lai", True), ("so_ket_qua", True)]


def test_khong_giu_cho_thi_goi_tu_kiem_khong_co_khoa(du_lieu):
    for d in (_khong_giu(du_lieu), {**du_lieu, "giuCho": []}):
        assert set(chay.an_danh_dau_vao(d)[0]) == {"dinhDang", "buoi", "clb", "hocSinh"}


def test_goi_y_chi_tieu_chay_duoc_khi_co_giu_cho(du_lieu):
    goi_y = _nap("dr1_goi_y", "web", "api", "phan_bo", "goi_y_chi_tieu.py")
    goi = _xep(du_lieu)["goi_tu_kiem"]
    kq = goi_y.goi_y(goi["du_lieu"], SEED, goi["ket_qua"])
    assert kq["ok"], kq["errors"]
    assert kq["data"]["khop"] is True


def test_goi_y_chi_tieu_khong_bot_duoi_so_cho_giu(du_lieu):
    """Toán 5 chỗ, 5 em được giữ chỗ, chỉ 1 em đạt điểm sàn: trống 4 chỗ. Thử chuyển 2 chỗ sang Robot thì bị từ chối ngay
    (xếp lại với số chỗ đó động cơ sẽ dừng); không giữ chỗ thì chuyển được."""
    goi_y = _nap("dr1_goi_y2", "web", "api", "phan_bo", "goi_y_chi_tieu.py")
    d = copy.deepcopy(du_lieu)
    next(c for c in d["clb"] if c["ma"] == "CLB003")["chiTieu"] = 5
    d["hocSinh"] += [{"ma": "HS%02d" % i, "hoTen": "x", "lop": "11A1",
                      "nv": [{"clb": "CLB003", "thi": True, "diem": 1, "huyChuong": None}]} for i in (8, 9, 10)]
    d["giuCho"] = [{"clb": "CLB003", "hs": "HS%02d" % i} for i in (5, 6, 8, 9, 10)]
    buoc = [{"tu": "CLB003", "den": "CLB002", "k": 2}]
    kq = goi_y.goi_y(d, SEED, buoc_tu_chon=buoc)
    assert not kq["ok"] and kq["errors"][0]["code"] == "ct1_cap_qua_thap", kq["errors"]
    assert goi_y.goi_y(_khong_giu(d), SEED, buoc_tu_chon=buoc)["ok"]
    assert goi_y.goi_y(d, SEED)["ok"]
