# -*- coding: utf-8 -*-
"""C3: ba câu hỏi một chạm sau khi xem kết quả (result_feedback, gui_phan_hoi, thong_ke_phan_hoi).

Fixture của C1: học kỳ TD (O1), s1 vào LD, s2 vào FD; lần xếp được chọn rồi học kỳ sang PUBLISHED. Mỗi lần thử nằm trong
BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, MS, _doc, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
CONG_BO = "update public.term set phase = 'PUBLISHED' where id = '%s'; " % G["TD"]
GUI = "select public.gui_phan_hoi('%s', '%%s', %%s)::text;" % G["TD"]
TK = "select public.thong_ke_phan_hoi('%s')::text;" % G["TD"]


def _pre(pg, them=""):  # noqa: F811
    return _lan(pg) + CHON + CONG_BO + them


def _gui(pg, actor, cau, gia_tri, pre=None):  # noqa: F811
    rc, out, err = _as(pg, actor, _pre(pg) if pre is None else pre, GUI % (cau, gia_tri))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def test_tra_loi_tung_cau_va_doi_y(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _pre(pg), (GUI % ("hai_long", 3)) + (GUI % ("hieu", 2)) + (GUI % ("hai_long", 1))
                       + "select hai_long || ':' || hieu || ':' || coalesce(cong_bang::text, '-') from public.result_feedback;")
    assert rc == 0, err
    dong = out.splitlines()
    a, b, c = (json.loads(x) for x in dong[:3])
    assert a["ok"] and a["data"] == {"hai_long": 3, "hieu": None, "cong_bang": None}
    assert b["data"] == {"hai_long": 3, "hieu": 2, "cong_bang": None}
    assert c["data"] == {"hai_long": 1, "hieu": 2, "cong_bang": None}
    assert dong[3] == "1:2:-"


@pytest.mark.parametrize("cau,gia_tri", [("hai_long", 0), ("hai_long", 4), ("ten_la", 2), ("hieu", "null")])
def test_du_lieu_sai(pg, cau, gia_tri):  # noqa: F811
    assert _ma(_gui(pg, "s1", cau, gia_tri)) == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["s3", "a1", "c1", "p1", "o1"])
def test_khong_co_ket_qua_thi_khong_tra_loi(pg, actor):  # noqa: F811
    assert _ma(_gui(pg, actor, "hai_long", 2)) == "khong_du_quyen"


def test_chua_cong_bo_hoac_da_luu_tru_thi_dong(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", "hai_long", 2, pre=_lan(pg) + CHON + "update public.term set phase = 'ALLOCATED' where id = '%s';" % G["TD"])) == "phan_hoi_da_dong"
    assert _ma(_gui(pg, "s1", "hai_long", 2, pre=_pre(pg, "update public.term set phase = 'ARCHIVED' where id = '%s';" % G["TD"]))) == "phan_hoi_da_dong"


def test_chua_chon_lan_xep_thi_khong_tra_loi(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", "hai_long", 2, pre=_lan(pg) + CONG_BO)) == "khong_du_quyen"


def test_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", "hai_long", 2, pre=_pre(pg, BAT_CHI_DOC))) == "che_do_chi_doc"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", GUI % ("hai_long", 2))
    assert rc != 0
    rc, _, _ = pg.as_actor("anon", TK)
    assert rc != 0


@pytest.mark.parametrize("actor", ["s1", "a1", "z1"])
def test_khong_ai_ghi_thang(pg, actor):  # noqa: F811
    pre = _pre(pg, "insert into public.result_feedback (term_id, org_id, membership_id, hai_long) "
                   "select '%s', org_id, id, 2 from public.membership where id = %s;" % (G["TD"], MS % U["s1"]))
    for dml in ("update public.result_feedback set hai_long = 3",
                "delete from public.result_feedback",
                "insert into public.result_feedback (term_id, org_id, membership_id, hai_long) select '%s', org_id, id, 1 "
                "from public.membership where id = %s" % (G["TD"], MS % U["s2"])):
        rc, out, err = _as(pg, actor, pre, dml + "; reset role; select count(*) || ':' || sum(hai_long) from public.result_feedback;")
        assert rc != 0 or out.splitlines()[-1] == "1:2", (dml, out, err)


@pytest.mark.parametrize("actor,thay", [("s1", "1"), ("s2", "0"), ("s3", "0"), ("a1", "0"), ("c1", "0")])
def test_chi_doc_dong_cua_minh(pg, actor, thay):  # noqa: F811
    pre = _pre(pg, "insert into public.result_feedback (term_id, org_id, membership_id, hai_long) "
                   "select '%s', org_id, id, 2 from public.membership where id = %s;" % (G["TD"], MS % U["s1"]))
    assert _doc(pg, actor, pre, "select count(*) from public.result_feedback;") == thay


def _them(n):
    """n dòng phản hồi giả cho học sinh O1 (có kết quả hay không không quan trọng với thống kê)."""
    return ("insert into public.result_feedback (term_id, org_id, membership_id, hai_long, hieu, cong_bang) "
            "select '%s', m.org_id, m.id, 3, 2, (row_number() over (order by m.id))::int %% 3 + 1 "
            "from public.membership m where m.org_id = (select org_id from public.term where id = '%s') limit %d;"
            % (G["TD"], G["TD"], n))


def test_thong_ke_an_phan_bo_khi_it_nguoi(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "a1", _pre(pg, _them(3)), TK))
    assert kq["ok"] and kq["data"]["co_ket_qua"] == 2 and kq["data"]["tra_loi"] == 3 and kq["data"]["phan_bo"] is None


def test_thong_ke_du_nguoi(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _pre(pg, _them(5)), TK + " reset role; select count(*) from public.result_feedback;")
    assert rc == 0, err
    dong = out.splitlines()
    n = int(dong[-1])
    if n < 5:
        pytest.skip("fixture O1 có ít hơn 5 thành viên")
    kq = json.loads(dong[0])
    pb = kq["data"]["phan_bo"]
    assert pb["hai_long"] == [0, 0, n] and pb["hieu"] == [0, n, 0] and sum(pb["cong_bang"]) == n


@pytest.mark.parametrize("actor", ["a2", "c1", "s1", "p1"])
def test_thong_ke_chi_admin(pg, actor):  # noqa: F811
    assert _ma(json.loads(_doc(pg, actor, _pre(pg, _them(5)), TK))) == "khong_du_quyen"


def test_platform_admin_xem_thong_ke(pg):  # noqa: F811
    assert json.loads(_doc(pg, "z1", _pre(pg), TK))["ok"]
