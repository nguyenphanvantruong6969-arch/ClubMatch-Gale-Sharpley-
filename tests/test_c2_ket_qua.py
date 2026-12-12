# -*- coding: utf-8 -*-
"""C2: hoc sinh xem ket qua cua minh; thong bao `ket_qua_cong_bo` khi hoc ky chuyen sang PUBLISHED.

Dung fixture va helper cua C1 (hoc ky TD cua O1, s1 vao LD, s2 vao FD). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import MOI, _doc, _lan  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

DEM_TB = ("select coalesce(string_agg(u, ',' order by u), '-') from (select case n.user_id %s end as u "
          "from public.notification n where n.kind = 'ket_qua_cong_bo') x;")
TEN = " ".join("when '%s' then '%s'" % (U[k], k) for k in ("a1", "s1", "s2", "s3", "c1"))
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
SANG = "update public.term set phase = '%s' where id = '{TD}';"


def _sang(*giai_doan):
    return "".join((SANG % g).format(TD=G["TD"]) for g in giai_doan)


def _tb(pg, pre):  # noqa: F811
    return _doc(pg, "a1", pre, "reset role; " + DEM_TB % TEN)


def test_cong_bo_bao_cho_moi_hoc_sinh_co_ket_qua(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _lan(pg) + _sang("ALLOCATED"),
                       "select public.chon_lan_xep(%s)::text; select public.chuyen_giai_doan('%s', 'PUBLISHED')::text; "
                       "reset role; %s" % (MOI, G["TD"], DEM_TB % TEN))
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["ok"] and json.loads(dong[1])["ok"], dong
    assert dong[-1] == "s1,s2"


def test_chua_chon_lan_nao_thi_khong_bao(pg):  # noqa: F811
    assert _tb(pg, _lan(pg) + _sang("PUBLISHED")) == "-"


def test_khong_bao_trung_khi_doi_qua_lai(pg):  # noqa: F811
    pre = _lan(pg) + CHON + _sang("PUBLISHED", "ALLOCATED", "PUBLISHED", "APPEAL")
    assert _tb(pg, pre) == "s1,s2"
    assert _doc(pg, "a1", pre, "reset role; select count(*) from public.notification where kind = 'ket_qua_cong_bo';") == "2"


@pytest.mark.parametrize("giai_doan", [("ALLOCATED",), ("ALLOCATED", "SETUP")])
def test_giai_doan_khac_khong_bao(pg, giai_doan):  # noqa: F811
    assert _tb(pg, _lan(pg) + CHON + _sang(*giai_doan)) == "-"


def test_hoc_sinh_chi_thay_thong_bao_cua_minh(pg):  # noqa: F811
    pre = _lan(pg) + CHON + _sang("PUBLISHED")
    out = _doc(pg, "s1", pre, "select public.thong_bao_cua_toi(10)::text;")
    hop = json.loads(out)
    hop = hop.get("data", hop)
    loai = [m for m in hop["muc"] if m["kind"] == "ket_qua_cong_bo"]
    assert len(loai) == 1 and loai[0]["payload"]["term_id"] == G["TD"] and loai[0]["org_slug"]
    assert _doc(pg, "s1", pre, "select count(*) from public.notification where user_id <> '%s';" % U["s1"]) == "0"


def test_hoc_sinh_doc_duoc_du_lieu_trang_ket_qua(pg):  # noqa: F811
    """Trang C2 can: dong ket qua cua em (kem so boc tham va cac dong ly do), ten buoi va ten CLB cua hoc ky."""
    pre = _lan(pg) + CHON + _sang("PUBLISHED")
    assert _doc(pg, "s1", pre, "select count(*) || ':' || count(lottery_no) || ':' || bool_and(jsonb_typeof(lines) = 'array') "
                               "from public.allocation_result;") == "1:1:true"
    assert _doc(pg, "s1", pre, "select count(*) from public.session_day where term_id = '%s';" % G["TD"]) != "0"
    assert _doc(pg, "s1", pre, "select count(*) from public.club where id in ('%s', '%s');" % (G["LD"], G["FD"])) == "2"
    assert _doc(pg, "s3", pre, "select count(*) from public.allocation_result;") == "0"
