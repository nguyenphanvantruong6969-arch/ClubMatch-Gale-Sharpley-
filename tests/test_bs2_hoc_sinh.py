# -*- coding: utf-8 -*-
"""BS2 L2: học sinh nộp danh sách vòng 2 (vong2_cua_toi, gui_nguyen_vong_vong2).

Fixture như test_bs2_vong_2: s1 có chỗ ở LD, s2 chưa có chỗ (buổi dD). Thêm CLB LE (giới hạn, 3 chỗ) cùng buổi để có thứ tự để chọn.
"""
import json

import pytest

from test_bs2_vong_2 import MO, DONG, _chay, _dv, _vong1  # noqa: F401
from test_c1_phan_bo import BAT_CHI_DOC, MS, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

LE_SQL = ("insert into public.club (id, term_id, day_id, name, type, capacity, approved, created_by) values "
          "('00000000-0000-0000-0000-0000000000e1', '%s', '%s', 'LE', 'LIMITED', 3, true, '%s'); " % (G["TD"], G["dD"], U["a1"]))
LE = "00000000-0000-0000-0000-0000000000e1"


def _mo(sau="", truoc=""):
    """Vòng 1 + CLB LE, rồi admin a1 mở vòng 2."""
    return (_vong1() + LE_SQL + truoc + "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
            "perform public.mo_vong_2('%s'); end $$; reset role; " % (U["a1"], G["TD"]) + sau)


def _gui(clubs, day="dD"):
    arr = "array[%s]::uuid[]" % ", ".join("'%s'" % c for c in clubs)
    return "select public.gui_nguyen_vong_vong2('%s', '%s', %s)::text;" % (G["TD"], G[day], arr)


CUA_TOI = "select public.vong2_cua_toi('%s')::text;" % G["TD"]


def test_hoc_sinh_thay_clb_con_cho_cua_buoi_minh_chua_co_cho(pg):  # noqa: F811
    kq = _chay(pg, "s2", _mo(), CUA_TOI)[0]
    assert kq["ok"] and kq["data"]["dang_mo"] is True and kq["data"]["trang_thai"] == "mo"
    ngay = kq["data"]["ngay"]
    assert len(ngay) == 1 and ngay[0]["day_id"] == G["dD"]
    assert {c["name"] for c in ngay[0]["clb"]} == {"LD", "LE"} and ngay[0]["da_chon"] == []


def test_em_da_co_cho_khong_thay_buoi_nao(pg):  # noqa: F811
    kq = _chay(pg, "s1", _mo(), CUA_TOI)[0]
    assert kq["ok"] and kq["data"]["ngay"] == []


@pytest.mark.parametrize("actor", ["a1", "c1", "s3", "o1"])
def test_nguoi_khac_khong_co_du_lieu(pg, actor):  # noqa: F811
    kq = _chay(pg, actor, _mo(), CUA_TOI)[0]
    assert kq["ok"] and kq["data"] is None


def test_chua_mo_vong_2_thi_khong_co_du_lieu(pg):  # noqa: F811
    assert _chay(pg, "s2", _vong1(), CUA_TOI)[0]["data"] is None


def test_nop_thu_tu_va_nop_lai_thay_the(pg):  # noqa: F811
    a, b, c = _chay(pg, "s2", _mo(), _gui([G["LD"], LE]), _gui([LE]), CUA_TOI)
    assert a["ok"] and a["data"]["da_chon"] == [G["LD"], LE] and b["ok"]
    assert c["data"]["ngay"][0]["da_chon"] == [LE]


def test_nop_danh_sach_rong_xoa_danh_sach(pg):  # noqa: F811
    _, b, c = _chay(pg, "s2", _mo(), _gui([LE]), _gui([]), CUA_TOI)
    assert b["ok"] and c["data"]["ngay"][0]["da_chon"] == []


@pytest.mark.parametrize("clubs,ma", [
    (["LD", "LD"], "du_lieu_sai"),                              # trùng
    (["FD"], "vong_2_clb_khong_hop_le"),                        # CLB tự do không có sức chứa
    (["L1"], "vong_2_clb_khong_hop_le"),                        # CLB của buổi/học kỳ khác
    (["00000000-0000-0000-0000-00000000dead"], "vong_2_clb_khong_hop_le"),
])
def test_clb_khong_hop_le(pg, clubs, ma):  # noqa: F811
    ds = [G.get(c, c) for c in clubs]
    assert _ma(_chay(pg, "s2", _mo(), _gui(ds))[0]) == ma


def test_qua_nam_clb(pg):  # noqa: F811
    nhieu = [G["LD"], LE] * 3
    assert _ma(_chay(pg, "s2", _mo(), _gui(nhieu))[0]) == "du_lieu_sai"


def test_clb_het_cho_khong_chon_duoc(pg):  # noqa: F811
    day = "update public.club set capacity = 1 where id = '%s'; " % G["LD"]    # LD còn 0 chỗ vì s1 đang giữ
    pre = _vong1() + LE_SQL + day
    pre += ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform public.mo_vong_2('%s'); end $$; reset role; "
            % (U["a1"], G["TD"]))
    assert _ma(_chay(pg, "s2", pre, _gui([G["LD"]]))[0]) == "vong_2_clb_khong_hop_le"
    assert _chay(pg, "s2", pre, _gui([LE]))[0]["ok"]


def test_em_da_co_cho_khong_nop_duoc(pg):  # noqa: F811
    assert _ma(_chay(pg, "s1", _mo(), _gui([LE]))[0]) == "khong_du_quyen"


@pytest.mark.parametrize("actor", ["a1", "c1", "s3"])
def test_khong_phai_hoc_sinh_cua_truong(pg, actor):  # noqa: F811
    assert _ma(_chay(pg, actor, _mo(), _gui([LE]))[0]) == "khong_du_quyen"


def test_cua_chua_mo_hoac_da_dong(pg):  # noqa: F811
    assert _ma(_chay(pg, "s2", _vong1() + LE_SQL, _gui([LE]))[0]) == "vong_2_chua_mo"
    dong = "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform public.dong_vong_2('%s'); end $$; reset role; " % (U["a1"], G["TD"])
    assert _ma(_chay(pg, "s2", _mo(sau=dong), _gui([LE]))[0]) == "vong_2_da_dong"
    kq = _chay(pg, "s2", _mo(sau=dong), CUA_TOI)[0]
    assert kq["data"]["dang_mo"] is False and kq["data"]["trang_thai"] == "dong"


def test_het_han_thi_dong(pg):  # noqa: F811
    het = "update public.round2_window set het_han = now() - interval '1 minute'; "
    assert _ma(_chay(pg, "s2", _mo(sau=het), _gui([LE]))[0]) == "vong_2_da_dong"


def test_che_do_chi_doc_chan_nop(pg):  # noqa: F811
    assert _ma(_chay(pg, "s2", _mo(sau=BAT_CHI_DOC), _gui([LE]))[0]) == "che_do_chi_doc"


def test_clb_tuyen_chon_can_diem(pg):  # noqa: F811
    them = ("insert into public.club (id, term_id, day_id, name, type, capacity, approved, setup_answers, created_by) values "
            "('00000000-0000-0000-0000-0000000000e2', '%s', '%s', 'LS', 'SELECTIVE', 2, true, '{\"diem_san\":\"5\"}', '%s'); " % (G["TD"], G["dD"], U["a1"]))
    kq = _chay(pg, "s2", _mo(truoc=them), CUA_TOI)[0]
    assert "LS" not in {c["name"] for c in kq["data"]["ngay"][0]["clb"]}
    assert _ma(_chay(pg, "s2", _mo(truoc=them), _gui(["00000000-0000-0000-0000-0000000000e2"]))[0]) == "vong_2_clb_khong_hop_le"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    for f in (CUA_TOI, _gui([LE])):
        rc, _, _ = pg.as_actor("anon", f)
        assert rc != 0


def test_khong_ghi_thang_bang(pg):  # noqa: F811
    rc, _, _ = _as(pg, "s2", _mo(), "insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank) "
                   "select '%s', org_id, %s, '%s', '%s', 1 from public.term where id = '%s';" % (G["TD"], MS % U["s2"], G["dD"], LE, G["TD"]))
    assert rc != 0
