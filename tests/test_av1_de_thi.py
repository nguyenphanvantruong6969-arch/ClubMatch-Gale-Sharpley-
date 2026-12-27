"""AV1: đề thử thách chỉ được trả khi lượt còn đang làm (chưa nộp, còn hạn)."""

import pytest
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401
from test_w4_rls import beh, code, js, start, du_lieu_w4  # noqa: F401

DOC_LAI = "select public.lay_de_thi(:'aid')::text;"
VAO_LAI = "select public.bat_dau_thu_thach('%(CH1)s')::text;"


@pytest.fixture(scope="module", autouse=True)
def du_lieu(pg, du_lieu_w4):  # noqa: F811
    return du_lieu_w4


def _goi(pg, truoc, lenh):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + truoc + lenh)
    assert rc == 0, err
    return js(out[-1])


def test_dang_lam_thi_doc_duoc_de(pg):  # noqa: F811
    for lenh in (DOC_LAI, VAO_LAI):
        r = _goi(pg, "", lenh)
        assert r["ok"] is True and r["data"]["questions"], lenh


def test_da_nop_thi_khong_tra_de(pg):  # noqa: F811
    r = _goi(pg, "update public.attempt set submitted_at = clock_timestamp() where id = :'aid';\n", DOC_LAI)
    assert code(r) == "da_nop" and not r.get("data")


@pytest.mark.parametrize("tre", ["1 second", "20 seconds", "1 hour"])
def test_qua_han_thi_khong_tra_de_o_ca_hai_ham(pg, tre):  # noqa: F811
    het = "update public.attempt set deadline_at = clock_timestamp() - interval '%s' where id = :'aid';\n" % tre
    for lenh in (DOC_LAI, VAO_LAI):
        r = _goi(pg, het, lenh)
        assert code(r) == "het_gio" and not r.get("data"), lenh
