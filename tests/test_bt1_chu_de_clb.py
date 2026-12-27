# -*- coding: utf-8 -*-
"""BT1: chủ đề của câu lạc bộ. Người phụ trách hoặc admin trường chọn; học sinh chỉ đọc; không đi vào phân bổ.

Fixture như test_xt1_xem_truoc: P1 (c1 phụ trách) và P2 (không ai) ở TP = PRECHECK, xem trước đang bật. Dữ liệu MÔ PHỎNG.
"""
import os

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma  # noqa: F401
from test_w2_rls import MIGRATIONS, U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_xt1_xem_truoc import P1, P2, SAN, TP, _chay, _jwt, _kq, _pha, _xem

TEP = next(p for p in MIGRATIONS if os.path.basename(p).endswith("_bt1_chu_de_clb.sql"))


def _dat(clb=(P1,), ma=("robot",)):
    return "public.dat_chu_de_clb(array[%s]::uuid[], array[%s]::text[])" % (
        ", ".join("'%s'" % c for c in clb), ", ".join("null" if m is None else "'%s'" % m for m in ma))


def _lam(actor="c1", **kw):
    return _jwt(actor, "perform %s;" % _dat(**kw))


def _chu_de(pg, pre):  # noqa: F811
    return {c["name"]: c["chu_de"] for c in _xem(pg, pre)["data"]["clb"]}


def test_chua_chon_thi_null(pg):  # noqa: F811
    assert _chu_de(pg, SAN) == {"P1": None, "P2": None}


@pytest.mark.parametrize("actor", ["c1", "a1"])
def test_nguoi_phu_trach_va_admin_chon_duoc(pg, actor):  # noqa: F811
    pre = SAN + _lam(actor)
    assert _chu_de(pg, pre) == {"P1": "robot", "P2": None}
    out = _chay(pg, pre, "reset role; select after ->> 'chu_de' from public.audit_log where action = 'dat_chu_de_clb' and entity_id = '%s';" % P1)
    assert out == ["robot"]


def test_admin_chon_nhieu_mot_lan_va_bo_chon(pg):  # noqa: F811
    pre = SAN + _lam("a1", clb=(P1, P2), ma=("robot", "co_vua"))
    assert _chu_de(pg, pre) == {"P1": "robot", "P2": "co_vua"}
    assert _chu_de(pg, pre + _lam("a1", clb=(P1, P2), ma=("", "co_vua"))) == {"P1": None, "P2": "co_vua"}


def test_khong_doi_thi_khong_ghi_nhat_ky(pg):  # noqa: F811
    pre = SAN + _lam() + _lam() + _lam("a1", clb=(P2,), ma=("",))
    assert _chay(pg, pre, "reset role; select count(*) from public.audit_log where action = 'dat_chu_de_clb';")[-1] == "1"


def test_mot_clb_khong_co_quyen_thi_khong_ghi_gi(pg):  # noqa: F811
    assert _ma(_kq(pg, _dat((P1, P2), ("robot", "toan")), actor="c1")) == "khong_du_quyen"
    assert _chu_de(pg, SAN + _lam("c1", clb=(P1, P2), ma=("robot", "toan"))) == {"P1": None, "P2": None}


@pytest.mark.parametrize("clb,actor", [(P2, "c1"), (P1, "s1"), (P1, "p1"), (P1, "a2"), (G["L3"], "a1"), (P1, "o1")])
def test_nguoi_khac_khong_chon_duoc(pg, clb, actor):  # noqa: F811
    assert _ma(_kq(pg, _dat((clb,)), actor=actor)) == "khong_du_quyen"


def test_an_danh_bi_tu_choi(pg):  # noqa: F811
    assert pg.as_actor("anon", "select %s;" % _dat())[0] != 0


@pytest.mark.parametrize("clb,ma", [
    ((P1,), ("Robot",)), ((P1,), ("a",)), ((P1,), ("x" * 31,)), ((P1,), ("<svg>",)), ((P1,), (None,)),
    ((P1,), ("robot", "toan")), ((P1, P1), ("robot", "toan")), ((), ()),
])
def test_dau_vao_sai(pg, clb, ma):  # noqa: F811
    assert _ma(_kq(pg, _dat(clb, ma), actor="a1")) == "du_lieu_sai"


@pytest.mark.parametrize("pha", ["SETUP", "OPEN", "CLOSED", "PUBLISHED", "MONITORING"])
def test_chon_duoc_o_moi_giai_doan_truoc_luu_tru(pg, pha):  # noqa: F811
    assert _kq(pg, _dat(), SAN + _pha(pha), "c1")["ok"]


def test_luu_tru_va_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(_kq(pg, _dat(), SAN + _pha("ARCHIVED"), "a1")) == "hoc_ky_da_luu_tru"
    assert _ma(_kq(pg, _dat(), SAN + BAT_CHI_DOC, "a1")) == "che_do_chi_doc"


def test_luu_gioi_thieu_giu_chu_de_va_nguoc_lai(pg):  # noqa: F811
    gt = _jwt("c1", "perform public.luu_gioi_thieu_clb('%s', null, 'Choi co', '', '');" % P1)
    for pre in (SAN + _lam() + gt, SAN + gt + _lam()):
        c = next(x for x in _xem(pg, pre)["data"]["clb"] if x["name"] == "P1")
        assert (c["chu_de"], c["buoi_thuong_lam"], c["description"]) == ("robot", "Choi co", "Mo ta P1")


def test_sao_chep_hoc_ky_giu_chu_de(pg):  # noqa: F811
    pre = SAN + _lam() + _jwt("a1", "perform public.sao_chep_hoc_ky('%s', 'HK sau');" % TP)
    out = _chay(pg, pre, "reset role; select g.chu_de from public.club_gioi_thieu g join public.club c on c.id = g.club_id "
                         "join public.term t on t.id = c.term_id where t.name = 'HK sau';")
    assert out == ["robot"]


def test_khong_ghi_thang_cot(pg):  # noqa: F811
    from test_w2_rls import _as
    rc, _, err = _as(pg, "a1", SAN + _lam(), "update public.club_gioi_thieu set chu_de = 'toan';")
    assert rc != 0 and "permission denied" in err


def test_khong_cham_phieu_nguyen_vong_huy_chuong(pg):  # noqa: F811
    dem = ("reset role; select (select count(*) from public.registration) || ':' || (select count(*) from public.preference) "
           "|| ':' || (select count(*) from public.medal) || ':' || (select md5(string_agg(concat_ws('|', c.id, c.day_id, c.name, c.description, c.type, c.capacity, c.approved), ' ' order by c.id)) from public.club c);")
    assert _chay(pg, SAN, dem) == _chay(pg, SAN + _lam(), dem)


def test_chay_lai_migration_khong_doi_gi(pg):  # noqa: F811
    with open(TEP, encoding="utf-8") as f:
        sql = f.read()
    rc, out, err = pg.psql("begin; %s %s %s %s select chu_de from public.club_gioi_thieu; rollback;" % (SAN, _lam(), sql, sql), migration=True)
    assert rc == 0, err
    assert out.splitlines()[-1] == "robot"
