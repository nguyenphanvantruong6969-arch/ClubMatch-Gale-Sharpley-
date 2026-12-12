# -*- coding: utf-8 -*-
"""C5: danh sách CLB và danh sách lớp sau khi xếp (danh_sach_xep).

Fixture C1 + B1: học kỳ TD (O1), lần xếp: s1 vào LD, s2 vào FD; s1 lớp 10A1, s2 lớp 10A2; c1 phụ trách LD; h1 chủ nhiệm.
Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_b1_chu_nhiem import GAN, H1, du_lieu_b1  # noqa: F401
from test_c1_phan_bo import MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "
DS = "select public.danh_sach_xep('%s')::text;" % TD


def _ds(pg, actor, pre):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, DS)
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _cong_bo(pg, them=""):  # noqa: F811
    return _lan(pg) + CHON + (PHA % ("PUBLISHED", TD)) + them


def _lop_clb(kq):
    return sorted((h["lop"], h["club_id"]) for h in kq["data"]["hoc_sinh"])


@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_admin_thay_tat_ca_ngay_khi_chon(pg, actor):  # noqa: F811
    kq = _ds(pg, actor, _lan(pg) + CHON + (PHA % ("ALLOCATED", TD)))
    assert kq["ok"] and kq["data"]["pham_vi"] == "admin"
    assert _lop_clb(kq) == sorted([("10A1", G["LD"]), ("10A2", G["FD"])])
    assert {c["id"] for c in kq["data"]["clb"]} >= {G["LD"], G["FD"]}
    assert kq["data"]["buoi"] and all(set(b) == {"id", "label"} for b in kq["data"]["buoi"])


def test_khong_lo_du_lieu_thua(pg):  # noqa: F811
    kq = _ds(pg, "a1", _cong_bo(pg))
    for h in kq["data"]["hoc_sinh"]:
        assert set(h) == {"k", "day_id", "club_id", "ten", "ma", "lop"}


def test_giao_vien_clb_chi_thay_clb_minh(pg):  # noqa: F811
    kq = _ds(pg, "c1", _cong_bo(pg))
    assert kq["ok"] and kq["data"]["pham_vi"] == "giao_vien"
    assert _lop_clb(kq) == [("10A1", G["LD"])]
    assert G["FD"] not in {c["id"] for c in kq["data"]["clb"]}


def test_chu_nhiem_chi_thay_lop_minh(pg):  # noqa: F811
    kq = _ds(pg, "h1", _cong_bo(pg, GAN))
    assert kq["ok"] and kq["data"]["lop_duoc_gan"] == ["10A1"]
    assert _lop_clb(kq) == [("10A1", G["LD"])]


def test_chu_nhiem_chua_gan_lop_khong_xem(pg):  # noqa: F811
    assert _ma(_ds(pg, "h1", _cong_bo(pg))) == "khong_du_quyen"


@pytest.mark.parametrize("pha", ["ALLOCATED", "DEMAND_REVIEW"])
def test_giao_vien_chua_thay_truoc_cong_bo(pg, pha):  # noqa: F811
    pre = _lan(pg) + CHON + (PHA % (pha, TD)) + GAN
    assert _ma(_ds(pg, "c1", pre)) == "chua_cong_bo"
    assert _ma(_ds(pg, "h1", pre)) == "chua_cong_bo"


def test_chua_chon_lan_xep(pg):  # noqa: F811
    assert _ma(_ds(pg, "a1", _lan(pg))) == "chua_chon_lan_xep"


@pytest.mark.parametrize("actor", ["s1", "s2", "p1", "o1", "a2", "x1"])
def test_nguoi_khac_khong_xem(pg, actor):  # noqa: F811
    assert _ma(_ds(pg, actor, _cong_bo(pg))) in ("khong_du_quyen", "khong_tim_thay")


def test_giao_vien_da_roi_truong(pg):  # noqa: F811
    pre = _cong_bo(pg, "update public.membership set status = 'left' where user_id = '%s' and role = 'club_staff';" % U["c1"])
    assert _ma(_ds(pg, "c1", pre)) == "khong_du_quyen"


def test_hoc_ky_khong_ton_tai(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", "select public.danh_sach_xep(gen_random_uuid())::text;")
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[-1])) == "khong_tim_thay"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", DS)
    assert rc != 0


def test_giao_vien_van_khong_doc_thang_ket_qua(pg):  # noqa: F811
    rc, out, err = _as(pg, "c1", _cong_bo(pg), "select count(*) from public.allocation_result;")
    assert rc == 0, err
    assert out.splitlines()[-1] == "0"


BAO = ("reset role; select count(*) from public.notification where kind = 'danh_sach_san_sang' and user_id = '%s';")


def test_cong_bo_bao_giao_vien(pg):  # noqa: F811
    pre = _lan(pg) + CHON + GAN + (PHA % ("ALLOCATED", TD)) + (PHA % ("PUBLISHED", TD)) + (PHA % ("APPEAL", TD)) + (PHA % ("PUBLISHED", TD))
    for ai, ky_vong in (("c1", "1"), ("h1", "1"), ("s1", "0"), ("a1", "0")):
        rc, out, err = _as(pg, "a1", pre, BAO % U[ai])
        assert rc == 0, err
        assert out.splitlines()[-1] == ky_vong, ai


def test_chua_chon_lan_xep_thi_khong_bao(pg):  # noqa: F811
    pre = _lan(pg) + GAN + (PHA % ("PUBLISHED", TD))
    rc, out, err = _as(pg, "a1", pre, BAO % U["c1"])
    assert rc == 0, err
    assert out.splitlines()[-1] == "0"
