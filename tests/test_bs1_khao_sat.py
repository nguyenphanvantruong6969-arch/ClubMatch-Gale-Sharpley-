# -*- coding: utf-8 -*-
"""BS1: khảo sát tuần 3 (khao_sat_tuan3, khao_sat_cua_toi, gui_khao_sat, thong_ke_khao_sat, thong_ke_khao_sat_clb, chuông).

Fixture của C1: học kỳ TD (O1), s1 vào LD, s2 vào FD (buổi dD); lần xếp được chọn rồi học kỳ sang PUBLISHED. Mốc công bố đọc
từ audit_log nên mỗi ca tự chèn một dòng nhật ký lùi `ngay` ngày. Cửa sổ: mở sau 21 ngày, đóng sau 35 ngày. Mỗi lần thử nằm trong
BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, MS, _doc, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
CONG_BO = "update public.term set phase = 'PUBLISHED' where id = '%s'; " % G["TD"]
TD = G["TD"]


def _nhat_ky(ngay):
    """Dòng audit_log: học kỳ TD chuyển sang PUBLISHED cách đây `ngay` ngày."""
    return ("insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after, at) "
            "select org_id, null, 'chuyen_giai_doan', 'term', id, '{\"phase\":\"ALLOCATED\"}', '{\"phase\":\"PUBLISHED\"}', "
            "now() - interval '%s days' from public.term where id = '%s'; " % (ngay, TD))


def _pre(pg, ngay=25, them=""):  # noqa: F811
    return _lan(pg) + CHON + CONG_BO + (_nhat_ky(ngay) if ngay is not None else "") + them


def GUI(club, hl, cl="true", nx="null"):
    return "select public.gui_khao_sat('%s', '%s', %s, %s, %s)::text;" % (TD, G[club], hl, cl, nx)


CUA_TOI = "select public.khao_sat_cua_toi('%s')::text;" % TD
TK = "select public.thong_ke_khao_sat('%s')::text;" % TD
TK_CLB = "select public.thong_ke_khao_sat_clb('%s')::text;"


def _gui(pg, actor, sql, pre=None):  # noqa: F811
    rc, out, err = _as(pg, actor, _pre(pg) if pre is None else pre, sql)
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _them(vao):
    """Dòng khảo sát giả: vao = {CLB: [điểm, ...]}. Mỗi dòng một học sinh mới của O1 (người dùng + membership tạo tại chỗ)."""
    sql = ""
    for club, diem in vao.items():
        for i, d in enumerate(diem):
            ma = "%s%d" % (club, i)
            sql += ("with u as (insert into neon_auth.\"user\" (name, email) values ('%(m)s', '%(m)s@x.test') returning id), "
                    "m as (insert into public.membership (org_id, user_id, role, status) select o.org_id, u.id, 'student', 'active' "
                    "from u, public.term o where o.id = '%(t)s' returning id, org_id) "
                    "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai, nhan_xet) "
                    "select '%(t)s', m.org_id, m.id, '%(c)s', %(d)d, %(d)d >= 3, case when %(d)d = 5 then 'tot' end from m; "
                    % {"m": ma.lower(), "t": TD, "c": G[club], "d": d})
    return sql


# ------------------------------------------------------------------ cửa sổ thời gian
@pytest.mark.parametrize("ngay,ma", [(None, "khao_sat_chua_mo"), (10, "khao_sat_chua_mo"), (20, "khao_sat_chua_mo"),
                                     (36, "khao_sat_da_dong"), (60, "khao_sat_da_dong")])
def test_ngoai_cua_so_khong_tra_loi(pg, ngay, ma):  # noqa: F811
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=_pre(pg, ngay))) == ma


@pytest.mark.parametrize("ngay", [22, 25, 34])
def test_trong_cua_so_tra_loi_duoc(pg, ngay):  # noqa: F811
    kq = _gui(pg, "s1", GUI("LD", 4, "false", "'  hay  '"), pre=_pre(pg, ngay))
    assert kq["ok"] and kq["data"] == {"club_id": G["LD"], "hai_long": 4, "chon_lai": False, "nhan_xet": "hay"}


def test_pha_khong_hop_le_thi_dong(pg):  # noqa: F811
    pre = _lan(pg) + CHON + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % TD + _nhat_ky(25)
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=pre)) == "khao_sat_chua_mo"
    pre = _pre(pg, 25, "update public.term set phase = 'ARCHIVED' where id = '%s';" % TD)
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=pre)) == "khao_sat_da_dong"


def test_sua_duoc_khi_cua_so_mo(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _pre(pg), GUI("LD", 2) + GUI("LD", 5, "true", "'ok'")
                       + "select hai_long || ':' || chon_lai || ':' || coalesce(nhan_xet, '-') || ':' || count(*) over () "
                         "from public.khao_sat_tuan3;")
    assert rc == 0, err
    assert out.splitlines()[-1] == "5:true:ok:1"


def test_khong_sua_sau_khi_dong(pg):  # noqa: F811
    cu = ("insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) "
          "select '%s', org_id, id, '%s', 2, true from public.membership where id = %s;" % (TD, G["LD"], MS % U["s1"]))
    rc, out, err = _as(pg, "s1", _pre(pg, 40, cu), GUI("LD", 5)
                       + "reset role; select hai_long from public.khao_sat_tuan3;")
    assert rc == 0, err
    dong = out.splitlines()
    assert _ma(json.loads(dong[0])) == "khao_sat_da_dong" and dong[-1] == "2"


# ------------------------------------------------------------------ dữ liệu và quyền
@pytest.mark.parametrize("hl,cl,nx", [(0, "true", "null"), (6, "true", "null"), (3, "null", "null"),
                                      (3, "true", "'%s'" % ("x" * 301))])
def test_du_lieu_sai(pg, hl, cl, nx):  # noqa: F811
    assert _ma(_gui(pg, "s1", GUI("LD", hl, cl, nx))) == "du_lieu_sai"


def test_nhan_xet_300_ky_tu_va_trong(pg):  # noqa: F811
    assert _gui(pg, "s1", GUI("LD", 3, "true", "'%s'" % ("x" * 300)))["ok"]
    assert _gui(pg, "s1", GUI("LD", 3, "true", "'   '"))["data"]["nhan_xet"] is None


def test_chi_tra_loi_ve_clb_dang_hoc(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", GUI("FD", 4))) == "khong_du_quyen"          # s1 học LD, không phải FD
    assert _gui(pg, "s2", GUI("FD", 4))["ok"]


def test_dung_clb_sau_khi_doi_cho(pg):  # noqa: F811
    """Sau công bố s1 được chuyển sang FD (placement_change): khảo sát phải về FD, không còn về LD."""
    doi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do) "
           "select '%s', %s, '%s', '%s', 1, 'nhan_loi_moi';" % (TD, MS % U["s1"], G["dD"], G["FD"]))
    pre = _pre(pg, 25, doi)
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=pre)) == "khong_du_quyen"
    assert _gui(pg, "s1", GUI("FD", 4), pre=pre)["ok"]


@pytest.mark.parametrize("actor", ["s3", "a1", "c1", "p1", "o1"])
def test_khong_co_cho_thi_khong_tra_loi(pg, actor):  # noqa: F811
    assert _ma(_gui(pg, actor, GUI("LD", 3))) == "khong_du_quyen"


def test_chua_chon_lan_xep(pg):  # noqa: F811
    pre = _lan(pg) + CONG_BO + _nhat_ky(25)
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=pre)) == "khong_du_quyen"


def test_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", GUI("LD", 4), pre=_pre(pg, 25, BAT_CHI_DOC))) == "che_do_chi_doc"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    for sql in (GUI("LD", 3), CUA_TOI, TK, TK_CLB % G["LD"]):
        rc, _, _ = pg.as_actor("anon", sql)
        assert rc != 0


@pytest.mark.parametrize("actor", ["s1", "a1", "z1"])
def test_khong_ai_ghi_thang(pg, actor):  # noqa: F811
    pre = _pre(pg, 25, "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) "
                       "select '%s', org_id, id, '%s', 2, true from public.membership where id = %s;" % (TD, G["LD"], MS % U["s1"]))
    for dml in ("update public.khao_sat_tuan3 set hai_long = 5",
                "delete from public.khao_sat_tuan3",
                "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) select '%s', org_id, id, '%s', 1, true "
                "from public.membership where id = %s" % (TD, G["FD"], MS % U["s2"])):
        rc, out, err = _as(pg, actor, pre, dml + "; reset role; select count(*) || ':' || sum(hai_long) from public.khao_sat_tuan3;")
        assert rc != 0 or out.splitlines()[-1] == "1:2", (dml, out, err)


@pytest.mark.parametrize("actor,thay", [("s1", "1"), ("s2", "0"), ("s3", "0"), ("a1", "0"), ("c1", "0"), ("z1", "0")])
def test_chi_doc_dong_cua_minh(pg, actor, thay):  # noqa: F811
    pre = _pre(pg, 25, "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) "
                       "select '%s', org_id, id, '%s', 2, true from public.membership where id = %s;" % (TD, G["LD"], MS % U["s1"]))
    assert _doc(pg, actor, pre, "select count(*) from public.khao_sat_tuan3;") == thay


# ------------------------------------------------------------------ học sinh xem
def test_khao_sat_cua_toi(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "s1", _pre(pg, 25), CUA_TOI))
    d = kq["data"]
    assert kq["ok"] and d["trang_thai"] == "dang_mo" and len(d["clb"]) == 1
    assert d["clb"][0]["club_id"] == G["LD"] and d["clb"][0]["da_tra_loi"] is False and d["mo"] < d["dong"]


@pytest.mark.parametrize("ngay,tt", [(None, "chua_cong_bo"), (3, "chua_mo"), (25, "dang_mo"), (40, "da_dong")])
def test_trang_thai_cua_so(pg, ngay, tt):  # noqa: F811
    assert json.loads(_doc(pg, "s1", _pre(pg, ngay), CUA_TOI))["data"]["trang_thai"] == tt


@pytest.mark.parametrize("actor", ["a1", "c1", "p1", "o1"])
def test_khao_sat_cua_toi_chi_hoc_sinh(pg, actor):  # noqa: F811
    assert _ma(json.loads(_doc(pg, actor, _pre(pg, 25), CUA_TOI))) == "khong_du_quyen"


# ------------------------------------------------------------------ tổng hợp
def test_tong_hop_an_khi_it_nguoi(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2]})), TK))
    d = kq["data"]
    assert kq["ok"] and d["tra_loi"] == 4 and d["tong"] is None and d["clb"] == [] and d["clb_an"] == 1


def test_tong_hop_du_nguoi(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1]})), TK))
    d = kq["data"]
    assert d["tra_loi"] == 5 and d["tong"]["diem_tb"] == 3 and d["tong"]["phan_bo"] == [1, 1, 1, 1, 1]
    assert d["tong"]["chon_lai"] == [3, 2] and d["tong"]["co_nhan_xet"] == 1
    assert len(d["clb"]) == 1 and d["clb"][0]["ten"] == "LD" and d["clb"][0]["tra_loi"] == 5 and d["clb_an"] == 0


def test_khong_tra_loi_nhan_xet(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 5, 5, 5, 5]})), TK))
    assert "tot" not in json.dumps(kq)


def test_che_bu_khi_phan_bi_che_nho(pg):  # noqa: F811
    """LD 5 câu, FD 2 câu: tổng(7) - LD(5) lộ FD(2) nên LD cũng bị che; tổng toàn bộ vẫn hiện."""
    d = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1], "FD": [4, 4]})), TK))["data"]
    assert d["tong"] is not None and d["clb"] == [] and d["clb_an"] == 2


def test_hai_clb_du_nguoi_deu_hien(pg):  # noqa: F811
    d = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1], "FD": [4, 4, 4, 4, 4, 4]})), TK))["data"]
    assert [c["ten"] for c in d["clb"]] == ["FD", "LD"] and d["clb_an"] == 0


def test_che_bu_chi_che_clb_nho_nhat(pg):  # noqa: F811
    d = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1], "FD": [4, 4, 4, 4, 4, 4], "SU": [3]})), TK))["data"]
    assert [c["ten"] for c in d["clb"]] == ["FD"] and d["clb_an"] == 2


@pytest.mark.parametrize("actor", ["a2", "c1", "s1", "p1"])
def test_thong_ke_chi_admin(pg, actor):  # noqa: F811
    assert _ma(json.loads(_doc(pg, actor, _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1]})), TK))) == "khong_du_quyen"


def test_platform_admin_xem_thong_ke(pg):  # noqa: F811
    assert json.loads(_doc(pg, "z1", _pre(pg, 25), TK))["ok"]


@pytest.mark.parametrize("actor,ok", [("a1", True), ("c1", True), ("z1", True), ("a2", False), ("s1", False), ("p1", False)])
def test_thong_ke_clb_quyen(pg, actor, ok):  # noqa: F811
    kq = json.loads(_doc(pg, actor, _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1]})), TK_CLB % G["LD"]))
    assert kq["ok"] is ok
    if ok:
        assert kq["data"]["tra_loi"] == 5 and kq["data"]["tong"]["diem_tb"] == 3
    else:
        assert _ma(kq) in ("khong_du_quyen",)


def test_thong_ke_clb_an_khi_it_nguoi(pg):  # noqa: F811
    kq = json.loads(_doc(pg, "c1", _pre(pg, 25, _them({"LD": [5, 4]})), TK_CLB % G["LD"]))
    assert kq["data"]["tra_loi"] == 2 and kq["data"]["tong"] is None


# ------------------------------------------------------------------ chuông
THONG_BAO = "select public.thong_bao_cua_toi(10)::text;"


def _bao(pg, actor, pre):  # noqa: F811
    d = json.loads(_doc(pg, actor, pre, THONG_BAO))["data"]
    return [m for m in d["muc"] if m["kind"] == "khao_sat_tuan3"]


def test_chuong_bao_khi_cua_so_mo(pg):  # noqa: F811
    m = _bao(pg, "s1", _pre(pg, 25))
    assert len(m) == 1 and m[0]["payload"]["term_id"] == TD and m[0]["term_name"]


@pytest.mark.parametrize("ngay", [None, 5, 40])
def test_chuong_khong_bao_ngoai_cua_so(pg, ngay):  # noqa: F811
    assert _bao(pg, "s1", _pre(pg, ngay)) == []


@pytest.mark.parametrize("actor", ["s3", "a1", "c1", "p1"])
def test_chuong_khong_bao_nguoi_khong_co_cho(pg, actor):  # noqa: F811
    assert _bao(pg, actor, _pre(pg, 25)) == []


def test_chuong_mot_lan_va_ngung_khi_da_tra_loi(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _pre(pg, 25), THONG_BAO + THONG_BAO)
    assert rc == 0, err
    assert sum(1 for m in json.loads(out.splitlines()[-1])["data"]["muc"] if m["kind"] == "khao_sat_tuan3") == 1
    assert _bao(pg, "s1", _pre(pg, 25, "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) "
                                       "select '%s', org_id, id, '%s', 4, true from public.membership where id = %s;"
                                       % (TD, G["LD"], MS % U["s1"]))) == []


def test_che_bu_ca_o_ham_theo_clb(pg):  # noqa: F811
    """LD 5 câu, FD 2 câu: hỏi thẳng thong_ke_khao_sat_clb(LD) cũng không được trả số liệu (nếu không, tổng trừ LD lộ FD)."""
    kq = json.loads(_doc(pg, "a1", _pre(pg, 25, _them({"LD": [5, 4, 3, 2, 1], "FD": [4, 4]})), TK_CLB % G["LD"]))
    assert kq["ok"] and kq["data"]["tra_loi"] == 5 and kq["data"]["tong"] is None
