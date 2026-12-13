# -*- coding: utf-8 -*-
"""D2: lich sinh hoat CLB (.ics). public.dat_lich, public.lich_hoc_ky, public.lich_cua_toi.

Fixture C1: hoc ky TD (O1), buoi dD, LD (Gioi han, giao vien c1), FD (Tu do); s1 vao LD, s2 vao FD.
Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
SANG = "update public.term set phase = '%s' where id = '{TD}';"


def _sang(g):
    return (SANG % g).format(TD=G["TD"])


def _gio(thu="3", bd="17:00", kt="18:30", day="dD"):
    return json.dumps([{"day_id": G[day], "thu": thu, "bat_dau": bd, "ket_thuc": kt}])


def _dat(tu="2027-01-04", den="2027-05-28", gio=None):
    return "select public.dat_lich('%s', '%s', '%s', '%s'::jsonb)::text;" % (G["TD"], tu, den, gio if gio is not None else _gio())


def _goi(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return [json.loads(x) for x in out.splitlines() if x.startswith("{")]


def _san_sang(pre_them=""):
    """Lan xep da chon, hoc ky PUBLISHED, admin da dat lich (chay voi vai a1 truoc khi doi vai)."""
    return (_lan(None) + CHON + _sang("PUBLISHED") + pre_them
            + "set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); %s reset role; "
            % (U["a1"], _dat().replace("::text", "")))


# ------------------------------------------------------------------ dat lich
@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_admin_dat_va_doc_lich(pg, actor):  # noqa: F811
    kq = _goi(pg, actor, "", _dat() + "select public.lich_hoc_ky('%s')::text;" % G["TD"])
    assert kq[0]["ok"], kq
    d = kq[1]["data"]
    assert (d["tu"], d["den"]) == ("2027-01-04", "2027-05-28")
    b = [x for x in d["buoi"] if x["day_id"] == G["dD"]][0]
    assert (b["thu"], b["bat_dau"], b["ket_thuc"]) == (3, "17:00", "18:30")


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1", "o1"])
def test_nguoi_khac_khong_dat(pg, actor):  # noqa: F811
    kq = _goi(pg, actor, "", _dat() + "select public.lich_hoc_ky('%s')::text;" % G["TD"])
    assert _ma(kq[0]) == "khong_du_quyen" and _ma(kq[1]) == "khong_du_quyen"


@pytest.mark.parametrize("tu,den", [("2027-05-01", "2027-01-01"), ("2027-01-01", "2028-03-01")])
def test_ngay_sai(pg, tu, den):  # noqa: F811
    assert _ma(_goi(pg, "a1", "", _dat(tu, den))[0]) == "ngay_lich_sai"


@pytest.mark.parametrize("gio,ma", [
    (_gio(bd="18:00", kt="17:00"), "gio_sai"), (_gio(bd="25:00", kt="26:00"), "gio_sai"), (_gio(bd="7h", kt="8h"), "gio_sai"),
    (_gio(bd="17:00", kt=""), "gio_sai"), (_gio(thu="8"), "du_lieu_sai"), ('[{"day_id": "x", "thu": "1"}]', "du_lieu_sai"),
    ('{"a": 1}', "du_lieu_sai"), ('[1]', "du_lieu_sai"),
])
def test_gio_sai_khong_ghi_gi(pg, gio, ma):  # noqa: F811
    kq = _goi(pg, "a1", "", _dat(gio=gio) + "select json_build_object('n', (select count(*) from public.term_calendar))::text;")
    assert _ma(kq[0]) == ma and kq[1]["n"] == 0


def test_buoi_cua_hoc_ky_khac_bi_tu_choi(pg):  # noqa: F811
    gio = json.dumps([{"day_id": G["d3"], "thu": "1"}])
    assert _ma(_goi(pg, "a1", "", _dat(gio=gio))[0]) == "du_lieu_sai"


def test_khong_gio_la_ca_ngay_va_bo_thu_thi_xoa(pg):  # noqa: F811
    kq = _goi(pg, "a1", "", _dat(gio=_gio(bd="", kt="")) + "select public.lich_hoc_ky('%s')::text;" % G["TD"]
              + _dat(gio=_gio(thu="")) + "select public.lich_hoc_ky('%s')::text;" % G["TD"])
    b1 = [x for x in kq[1]["data"]["buoi"] if x["day_id"] == G["dD"]][0]
    b2 = [x for x in kq[3]["data"]["buoi"] if x["day_id"] == G["dD"]][0]
    assert (b1["thu"], b1["bat_dau"]) == (3, None) and b2["thu"] is None


def test_ghi_audit(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", _dat() + _dat() + "reset role; select count(*) from public.audit_log where action = 'lich_clb';")
    assert rc == 0, err
    assert out.splitlines()[-1] == "2"


def test_chi_doc_chan_ghi(pg):  # noqa: F811
    assert _ma(_goi(pg, "a1", BAT_CHI_DOC, _dat())[0]) == "che_do_chi_doc"


@pytest.mark.parametrize("bang", ["term_calendar", "day_time"])
def test_khong_ghi_thang(pg, bang):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", "delete from public.%s;" % bang)
    assert rc != 0 and "permission denied" in err


# ------------------------------------------------------------------ lich cua toi
def _cua_toi(pg, actor, pre):  # noqa: F811
    return _goi(pg, actor, pre, "select public.lich_cua_toi('%s')::text;" % G["TD"])[-1]


def test_hoc_sinh_thay_clb_cua_minh(pg):  # noqa: F811
    d = _cua_toi(pg, "s1", _san_sang())["data"]
    assert [(m["club_id"], m["vai"], m["thu"], m["bat_dau"]) for m in d["muc"]] == [(G["LD"], "hoc_sinh", 3, "17:00")]
    assert (d["tu"], d["den"], d["term"]["id"]) == ("2027-01-04", "2027-05-28", G["TD"])
    assert _cua_toi(pg, "s2", _san_sang())["data"]["muc"][0]["club_id"] == G["FD"]


def test_giao_vien_thay_clb_phu_trach(pg):  # noqa: F811
    d = _cua_toi(pg, "c1", _san_sang())["data"]
    assert [(m["club_id"], m["vai"]) for m in d["muc"]] == [(G["LD"], "giao_vien")]


def test_doi_cho_sau_cong_bo_theo_cho_hien_tai(pg):  # noqa: F811
    doi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do) "
           "select '%s', id, '%s', null, null, 'tra_cho' from public.membership where user_id = '%s' and role = 'student';"
           % (G["TD"], G["dD"], U["s1"]))
    assert _cua_toi(pg, "s1", _san_sang(doi))["data"]["muc"] == []


def test_truoc_cong_bo_va_chua_co_lich(pg):  # noqa: F811
    assert _ma(_cua_toi(pg, "s1", _lan(None) + CHON)) == "chua_cong_bo"
    assert _ma(_cua_toi(pg, "s1", _lan(None) + CHON + _sang("PUBLISHED"))) == "chua_co_lich"


@pytest.mark.parametrize("actor", ["s3", "a2", "o1"])
def test_nguoi_ngoai_truong(pg, actor):  # noqa: F811
    assert _ma(_cua_toi(pg, actor, _san_sang())) == "khong_du_quyen"


def test_hoc_sinh_khong_doc_bang(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _san_sang(), "select count(*) from public.term_calendar; select count(*) from public.day_time;")
    assert rc == 0, err
    assert out.splitlines()[-2:] == ["0", "0"]
