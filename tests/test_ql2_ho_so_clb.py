# -*- coding: utf-8 -*-
"""QL2: hồ sơ CLB xuyên học kỳ, ghi chú bàn giao. Fixture C1: học kỳ TD (c1 phụ trách LD), s1 ở LD, s2 ở FD.

Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json
import os

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _lan, _ma  # noqa: F401
from test_ql1_tinh_hinh_clb import CHON, PHA, _buoi, _them_hs  # noqa: F401
from test_w2_rls import MIGRATIONS, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD, DD, L3 = G["TD"], G["LD"], G["FD"], G["dD"], G["L3"]
TEP = next(p for p in MIGRATIONS if os.path.basename(p).endswith("_ql2_ho_so_clb.sql"))


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    return _lan(pg) + CHON + (PHA % (pha, TD)) + them


def _jwt(actor, sql):
    return "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $x$; " % (U[actor], sql)


def _chep(ten="HK sau"):
    """Admin sao chép TD; học kỳ mới tên `ten`."""
    return _jwt("a1", "perform public.sao_chep_hoc_ky('%s', '%s');" % (TD, ten))


def _moi(club_cu=LD, ten="HK sau"):
    """id CLB bản sao của `club_cu` trong học kỳ `ten` (chỉ dùng ở phần chạy bằng chủ sở hữu hoặc admin)."""
    return ("(select n.id from public.club n join public.term t on t.id = n.term_id and t.name = '%s' "
            "join public.club o on o.id = '%s' where n.name = o.name)" % (ten, club_cu))


def _goi(pg, pre, body, actor="a1"):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _ho_so(pg, pre, club=LD, actor="a1"):  # noqa: F811
    return json.loads(_goi(pg, pre, "select public.ho_so_clb('%s')::text;" % club, actor)[0])


def _ghi_chu(club=LD, a="Đông vui", b="", c=""):
    return "select public.them_ban_giao('%s', '%s', '%s', '%s')::text; " % (club, a, b, c)


def _them(actor="c1", club=LD, noi_dung="Đông vui"):
    return _jwt(actor, "perform public.them_ban_giao('%s', '%s', '', '');" % (club, noi_dung))


def _id_ghi_chu(noi_dung="Đông vui"):
    return "(select id from public.club_ban_giao where viec_tot = '%s')" % noi_dung


# ------------------------------------------------------------------ mỗi CLB một hồ sơ
def test_moi_clb_co_ho_so_rieng(pg):  # noqa: F811
    rc, out, err = pg.psql("select count(*), count(goc_id), count(distinct goc_id) from public.club;")
    assert rc == 0, err
    a, b, c = out.split("|")
    assert a == b == c and int(a) > 0


def test_clb_moi_cua_admin_tu_co_ho_so(pg):  # noqa: F811
    out = _goi(pg, "", "insert into public.club (term_id, day_id, name, type, created_by) values ('%s', '%s', 'Moi', 'FREE', '%s'); " % (G["TS"], G["dS"], U["a1"])
               + "reset role; select g.org_id = t.org_id, g.name from public.club c join public.club_goc g on g.id = c.goc_id "
               "join public.term t on t.id = c.term_id where c.name = 'Moi';")
    assert out == ["t|Moi"]


@pytest.mark.parametrize("cau", [
    "update public.club set goc_id = null where id = '%s';" % LD,
    "update public.club set goc_id = gen_random_uuid() where id = '%s';" % LD,
    "insert into public.club (term_id, day_id, name, type, goc_id) values ('%s', '%s', 'x', 'FREE', gen_random_uuid());" % (TD, DD),
])
def test_khong_doi_goc_truc_tiep(pg, cau):  # noqa: F811
    rc, _, _ = _as(pg, "a1", "", cau)
    assert rc != 0


def test_khong_gan_ho_so_cua_truong_khac(pg):  # noqa: F811
    """Ngay cả chủ sở hữu (ngoài hàm) cũng không nối CLB sang hồ sơ của trường khác."""
    rc, _, err = pg.psql("begin; update public.club set goc_id = (select goc_id from public.club where id = '%s') "
                         "where id = '%s'; rollback;" % (L3, LD), migration=True)
    assert rc != 0 and "goc" in err


@pytest.mark.parametrize("actor", ["a1", "c1", "s1", "p1", "anon"])
def test_khong_ai_doc_bang_truc_tiep(pg, actor):  # noqa: F811
    for bang in ("club_goc", "club_ban_giao"):
        rc, out, _ = pg.as_actor(actor, "select count(*) from public.%s;" % bang)
        assert rc != 0 or out == "0"


# ------------------------------------------------------------------ sao chép và lấp dữ liệu cũ
def test_sao_chep_giu_lien_ket(pg):  # noqa: F811
    out = _goi(pg, _san(pg) + _chep(), "reset role; select count(*), count(*) filter (where n.goc_id = o.goc_id) "
               "from public.club n join public.term t on t.id = n.term_id and t.name = 'HK sau' "
               "join public.club o on o.term_id = '%s' and o.name = n.name;" % TD)
    tong, noi = out[0].split("|")
    assert tong == noi and int(tong) > 0


def _lap_lai(pg, truoc, kiem):  # noqa: F811
    """Xoá mọi liên kết rồi chạy lại nguyên tệp migration (như CSDL cũ trước QL2)."""
    sql = open(TEP, encoding="utf-8").read()
    xoa = "update public.club set goc_id = null; delete from public.club_goc; "
    rc, out, err = pg.psql("begin; " + truoc + xoa + sql + "\n" + kiem + " rollback;", migration=True)
    assert rc == 0, err
    return out.splitlines()


def _chep_su(ten="HK sau"):
    return _jwt("a1", "perform public.sao_chep_hoc_ky('%s', '%s');" % (TD, ten)) + "select set_config('request.jwt.claim.sub', '', true); "


def _cap(a, b="HK sau"):
    return ("select (select goc_id from public.club where id = '%s') = (select goc_id from public.club where id = %s); "
            % (a, _moi(a, b)))


def test_lap_du_lieu_cu_noi_theo_copied_from(pg):  # noqa: F811
    out = _lap_lai(pg, _chep_su() + _chep_su("HK sau nua"), _cap(LD) +
                   "select count(*) = count(goc_id) from public.club; select count(distinct goc_id) from public.club where id in ('%s', %s, %s);"
                   % (LD, _moi(LD), _moi(LD, "HK sau nua")))
    assert out[-3:] == ["t", "t", "1"]


def test_lap_du_lieu_cu_khong_noi_ten_trung(pg):  # noqa: F811
    trung = ("update public.club set name = (select name from public.club where id = '%s') where id = '%s'; " % (LD, FD))
    kiem = ("select count(distinct c.goc_id) from public.club c join public.term t on t.id = c.term_id "
            "where t.id in ('%s', (select id from public.term where name = 'HK sau')) "
            "and c.name = (select name from public.club where id = '%s');" % (TD, LD))
    out = _lap_lai(pg, trung + _chep_su(), kiem)
    assert out[-1] == "4"  # hai CLB cùng tên ở cả hai kỳ: không đoán, mỗi CLB một hồ sơ


def test_lap_du_lieu_cu_khong_noi_ky_khong_sao_chep(pg):  # noqa: F811
    them = ("insert into public.term (id, org_id, name) select '00000000-0000-0000-0000-00000000aaaa', org_id, 'Ky khac' "
            "from public.term where id = '%s'; insert into public.session_day (id, term_id, label) values "
            "('00000000-0000-0000-0000-00000000aaab', '00000000-0000-0000-0000-00000000aaaa', 'T2'); "
            "insert into public.club (term_id, day_id, name, type) select '00000000-0000-0000-0000-00000000aaaa', "
            "'00000000-0000-0000-0000-00000000aaab', name, 'FREE' from public.club where id = '%s'; " % (TD, LD))
    out = _lap_lai(pg, them, "select count(distinct goc_id) from public.club where name = (select name from public.club where id = '%s');" % LD)
    assert out[-1] == "2"


def test_chay_lai_khong_doi_gi(pg):  # noqa: F811
    sql = open(TEP, encoding="utf-8").read()
    anh = "select md5(string_agg(id::text || coalesce(goc_id::text, '-'), ',' order by id)) from public.club; "
    rc, out, err = pg.psql("begin; " + anh + sql + "\n" + anh + "select count(*) from public.club_goc; select count(*) from public.club; rollback;",
                           migration=True)
    assert rc == 0, err
    d = out.splitlines()
    assert d[0] == d[-3] and d[-2] == d[-1]


# ------------------------------------------------------------------ nối / tách
def _kiem_goc(club_a, club_b):
    return "reset role; select (select goc_id from public.club where id = %s) = (select goc_id from public.club where id = %s); " % (club_a, club_b)


def _ky_moi():
    """Học kỳ trống của O1 có một CLB 'Cu' (không sao chép nên chưa nối)."""
    return ("insert into public.term (id, org_id, name) select '00000000-0000-0000-0000-00000000bbbb', org_id, 'Ky cu' "
            "from public.term where id = '%s'; insert into public.session_day (id, term_id, label) values "
            "('00000000-0000-0000-0000-00000000bbbc', '00000000-0000-0000-0000-00000000bbbb', 'T2'); "
            "insert into public.club (id, term_id, day_id, name, type) values ('00000000-0000-0000-0000-00000000bbbd', "
            "'00000000-0000-0000-0000-00000000bbbb', '00000000-0000-0000-0000-00000000bbbc', 'Cu', 'FREE'); " % TD)


CU = "00000000-0000-0000-0000-00000000bbbd"
def _noi_qua_admin():
    return ("reset role; create temporary table g as select goc_id from public.club where id = '%s'; "
            "create temporary table cu as select goc_id from public.club where id = '%s'; grant select on g, cu to authenticated; "
            "set local role authenticated; select public.noi_ho_so_clb('%s', (select goc_id from cu))::text; reset role; "
            "select (select goc_id from public.club where id = '%s') = (select goc_id from cu); "
            "select count(*) from public.club_goc where id = (select goc_id from g); "
            "select count(*) from public.audit_log where action = 'noi_ho_so_clb';" % (LD, CU, LD, LD))


def _goc_tam(ten, club):
    """Bảng tạm chứa goc_id của `club` để vai authenticated dùng làm đối số."""
    return "create temporary table %s as select goc_id from public.club where id = '%s'; grant select on %s to authenticated; " % (ten, club, ten)


def _noi_tam(club, ten):
    return "select public.noi_ho_so_clb('%s', (select goc_id from %s))::text; " % (club, ten)


def test_hoc_ky_da_co_clb_trong_ho_so_thi_tu_choi(pg):  # noqa: F811
    out = _goi(pg, _goc_tam("g", FD), _noi_tam(LD, "g") + "reset role; " + "select (select goc_id from public.club where id = '%s') "
               "<> (select goc_id from g);" % LD)
    assert _ma(json.loads(out[0])) == "ho_so_trung_hoc_ky" and out[1] == "t"


def test_noi_sang_truong_khac_bi_tu_choi(pg):  # noqa: F811
    out = _goi(pg, _goc_tam("g", L3), _noi_tam(LD, "g"))
    assert _ma(json.loads(out[0])) == "khong_du_quyen"


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1", "o1", "x1"])
def test_chi_admin_noi_tach(pg, actor):  # noqa: F811
    out = _goi(pg, _ky_moi() + _goc_tam("g", CU), _noi_tam(LD, "g") + "select public.tach_ho_so_clb('%s')::text;" % LD, actor)
    assert all(_ma(json.loads(x)) == "khong_du_quyen" for x in out)


def test_noi_tach_chi_doc(pg):  # noqa: F811
    out = _goi(pg, _ky_moi() + _goc_tam("g", CU) + BAT_CHI_DOC,
               _noi_tam(LD, "g") + "select public.tach_ho_so_clb('%s')::text;" % LD)
    assert [_ma(json.loads(x)) for x in out] == ["che_do_chi_doc"] * 2


def test_tach_va_ghi_chu_di_theo_clb(pg):  # noqa: F811
    pre = _san(pg) + _chep() + _them("c1")
    out = _goi(pg, pre, "select public.tach_ho_so_clb('%s')::text; reset role; " % LD +
               "select (select goc_id from public.club where id = '%s') <> (select goc_id from public.club where id = %s); "
               "select b.goc_id = c.goc_id from public.club_ban_giao b join public.club c on c.id = b.club_id; "
               "select count(*) from public.audit_log where action = 'tach_ho_so_clb';" % (LD, _moi()))
    assert json.loads(out[0])["ok"] and out[1:] == ["t", "t", "1"]


# ------------------------------------------------------------------ ghi chú bàn giao
@pytest.mark.parametrize("actor", ["c1", "a1", "z1"])
def test_them_ghi_chu(pg, actor):  # noqa: F811
    out = _goi(pg, "", _ghi_chu() + "select public.ho_so_clb('%s')::text;" % LD, actor)
    assert json.loads(out[0])["ok"]
    g = json.loads(out[1])["data"]["ghi_chu"]
    assert [(x["viec_tot"], x["cua_toi"], x["duoc_sua"]) for x in g] == [("Đông vui", True, True)]
    assert g[0]["ky"] and g[0]["tac_gia"]


@pytest.mark.parametrize("actor", ["s1", "p1", "a2", "o1", "x1", "n1"])
def test_nguoi_khac_khong_them_ghi_chu(pg, actor):  # noqa: F811
    assert _ma(json.loads(_goi(pg, "", _ghi_chu(), actor)[0])) == "khong_du_quyen"


def test_giao_vien_clb_khac_khong_them(pg):  # noqa: F811
    assert _ma(json.loads(_goi(pg, "", _ghi_chu(FD), "c1")[0])) == "khong_du_quyen"


@pytest.mark.parametrize("a,b,c", [("", "", ""), ("  ", " ", ""), ("x" * 1001, "", ""), ("", "", "x" * 1001)])
def test_ghi_chu_sai(pg, a, b, c):  # noqa: F811
    assert _ma(json.loads(_goi(pg, "", _ghi_chu(LD, a, b, c), "c1")[0])) == "du_lieu_sai"


def test_ghi_chu_1000_ky_tu_duoc(pg):  # noqa: F811
    assert json.loads(_goi(pg, "", _ghi_chu(LD, "x" * 1000), "c1")[0])["ok"]


def test_ghi_chu_che_do_chi_doc(pg):  # noqa: F811
    pre = _them("c1") + BAT_CHI_DOC
    out = _goi(pg, pre, _ghi_chu() + "reset role; select 1;", "c1")
    assert _ma(json.loads(out[0])) == "che_do_chi_doc"
    pre2 = _them("c1") + _goc_ghi_chu() + BAT_CHI_DOC
    out = _goi(pg, pre2, "select public.sua_ban_giao((select id from n), 'y', '', '')::text; "
               "select public.xoa_ban_giao((select id from n))::text;", "c1")
    assert [_ma(json.loads(x)) for x in out] == ["che_do_chi_doc"] * 2


def _goc_ghi_chu():
    """Bảng tạm id ghi chú 'Đông vui' để vai authenticated dùng."""
    return "create temporary table n as select id from public.club_ban_giao where viec_tot = 'Đông vui'; grant select on n to authenticated; "


@pytest.mark.parametrize("actor,duoc", [("c1", True), ("a1", True), ("a2", False), ("s1", False), ("o1", False)])
def test_sua_xoa_ghi_chu(pg, actor, duoc):  # noqa: F811
    out = _goi(pg, _them("c1") + _goc_ghi_chu(), "select public.sua_ban_giao((select id from n), 'Sửa', 'khó', '')::text; "
               "reset role; select viec_tot from public.club_ban_giao; set local role authenticated; "
               "select public.xoa_ban_giao((select id from n))::text; reset role; select count(*) from public.club_ban_giao;", actor)
    kq = json.loads(out[0])
    if duoc:
        assert kq["ok"] and out[1] == "Sửa" and out[3] == "0"
    else:
        assert _ma(kq) == "khong_du_quyen" and out[1] == "Đông vui" and out[3] == "1"


def test_giao_vien_khong_sua_ghi_chu_cua_nguoi_khac(pg):  # noqa: F811
    out = _goi(pg, _them("a1") + _goc_ghi_chu(), "select public.sua_ban_giao((select id from n), 'y', '', '')::text; "
               "select public.xoa_ban_giao((select id from n))::text; select public.ho_so_clb('%s')::text;" % LD, "c1")
    assert [_ma(json.loads(x)) for x in out[:2]] == ["khong_du_quyen"] * 2
    assert [(g["cua_toi"], g["duoc_sua"]) for g in json.loads(out[2])["data"]["ghi_chu"]] == [(False, False)]


def test_nhat_ky_khong_chua_noi_dung(pg):  # noqa: F811
    out = _goi(pg, _them("c1"), "reset role; select count(*) from public.audit_log where action = 'them_ban_giao'; "
               "select count(*) from public.audit_log where coalesce(before::text, '') || coalesce(after::text, '') like '%Đông vui%';")
    assert out == ["1", "0"]


def test_ghi_chu_con_lai_khi_xoa_clb(pg):  # noqa: F811
    out = _goi(pg, _them("c1") + "delete from public.club where id = '%s'; " % LD,
               "reset role; select club_id is null, goc_id is not null from public.club_ban_giao;")
    assert out == ["t|t"]


def test_ghi_chu_mo_coi_van_noi_lai_duoc(pg):  # noqa: F811
    """Xoá CLB có ghi chú: admin vẫn thấy hồ sơ đó trong danh sách nối, nối vào thì đọc lại được ghi chú."""
    pre = _them("c1") + "create temporary table g as select goc_id from public.club where id = '%s'; grant select on g to authenticated; " % LD
    pre += "delete from public.club where id = '%s'; " % LD
    out = _goi(pg, pre, "select count(*) from jsonb_array_elements(public.ho_so_clb('%s') -> 'data' -> 'ung_vien') x "
               "where x ->> 'goc_id' = (select goc_id::text from g); " % FD
               + "select public.noi_ho_so_clb('%s', (select goc_id from g))::text; select public.ho_so_clb('%s')::text;" % (FD, FD))
    assert out[0] == "1" and json.loads(out[1])["ok"]
    assert [x["viec_tot"] for x in json.loads(out[2])["data"]["ghi_chu"]] == ["Đông vui"]


def test_xoa_clb_khong_ghi_chu_thi_bo_ho_so(pg):  # noqa: F811
    pre = "create temporary table g as select goc_id from public.club where id = '%s'; delete from public.club where id = '%s'; " % (LD, LD)
    out = _goi(pg, pre, "reset role; select count(*) from public.club_goc where id = (select goc_id from g);")
    assert out == ["0"]


def test_xoa_ghi_chu_cuoi_cua_ho_so_mo_coi_thi_bo_ho_so(pg):  # noqa: F811
    pre = _them("c1") + _goc_ghi_chu() + "create temporary table g as select goc_id from public.club_ban_giao; delete from public.club where id = '%s'; " % LD
    out = _goi(pg, pre, "select public.xoa_ban_giao((select id from n))::text; reset role; "
               "select count(*) from public.club_goc where id = (select goc_id from g);")
    assert json.loads(out[0])["ok"] and out[1] == "0"


# ------------------------------------------------------------------ đọc hồ sơ
def test_ho_so_nhieu_ky(pg):  # noqa: F811
    pre = _san(pg) + _buoi(2, co_mat=1) + _chep()
    d = _ho_so(pg, pre, actor="c1")["data"]
    assert [k["term_name"] for k in d["ky"]][0] == "HK sau"
    cu = next(k for k in d["ky"] if k["club_id"] == LD)
    moi = next(k for k in d["ky"] if k["club_id"] != LD)
    assert (cu["so_em"], cu["so_buoi"], cu["ti_le"]) == (1, 1, 1.0)
    assert (moi["so_em"], moi["so_buoi"], moi["ti_le"], moi["khao_sat"]) == (None, None, None, None)
    assert cu["buoi"] and cu["type"] and cu["phase"] == "PUBLISHED"
    assert d["la_admin"] is False and d["ung_vien"] == []


def test_truoc_cong_bo_khong_lo_si_so(pg):  # noqa: F811
    d = _ho_so(pg, _san(pg, "ALLOCATED"))["data"]
    assert d["ky"][0]["so_em"] is None


@pytest.mark.parametrize("actor", ["a2", "s1", "s2", "p1", "o1", "x1", "n1"])
def test_nguoi_khac_khong_doc_ho_so(pg, actor):  # noqa: F811
    assert _ma(_ho_so(pg, _san(pg), actor=actor)) == "khong_du_quyen"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", "select public.ho_so_clb('%s');" % LD)
    assert rc != 0


def test_giao_vien_clb_khac_khong_doc(pg):  # noqa: F811
    assert _ma(_ho_so(pg, _san(pg), FD, "c1")) == "khong_du_quyen"


def test_giao_vien_cua_bat_ky_ky_nao_trong_ho_so_duoc_doc(pg):  # noqa: F811
    bo = "delete from public.club_staff where club_id = %s; create temporary table m as select %s as id; grant select on m to authenticated; " % (_moi(), _moi())
    out = _goi(pg, _san(pg) + _chep() + bo, "select public.ho_so_clb((select id from m))::text;", "c1")
    assert json.loads(out[0])["ok"]


def test_khong_lo_hoc_sinh(pg):  # noqa: F811
    out = _goi(pg, _san(pg) + _buoi(2), "reset role; create temporary table ms as select id::text as id from public.membership "
               "where role = 'student'; grant select on ms to authenticated; set local role authenticated; "
               "select count(*) from ms where public.ho_so_clb('%s')::text like '%%' || ms.id || '%%'; "
               "select public.ho_so_clb('%s')::text like '%%S001%%';" % (LD, LD))
    assert out == ["0", "f"]


@pytest.mark.parametrize("so,hien", [(4, False), (5, True)])
def test_khao_sat_theo_nguong_bs1(pg, so, hien):  # noqa: F811
    them = _them_hs(5) + ("insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) "
                          "select '%s', m.org_id, m.id, '%s', 5, true from public.membership m where m.student_code like 'X%%' "
                          "order by m.student_code limit %d; " % (TD, LD, so))
    k = _ho_so(pg, _san(pg) + them)["data"]["ky"][0]
    if hien:
        assert k["khao_sat"]["tra_loi"] == 5 and k["khao_sat"]["diem_tb"] == 5
    else:
        assert k["khao_sat"] is None


def test_ung_vien_chi_cho_admin_va_khong_trung_ky(pg):  # noqa: F811
    out = _goi(pg, _ky_moi(), "create temporary table u as select x ->> 'goc_id' as goc from jsonb_array_elements("
               "public.ho_so_clb('%s') -> 'data' -> 'ung_vien') x; reset role; "
               "select count(*) from u join public.club c on c.goc_id = u.goc::uuid where c.id = '%s'; "
               "select count(*) from u join public.club c on c.goc_id = u.goc::uuid where c.term_id = '%s'; "
               "select count(*) from u join public.club_goc g on g.id = u.goc::uuid where g.org_id <> (select org_id from public.term where id = '%s');"
               % (LD, CU, TD, TD))
    assert out == ["1", "0", "0"]


# ------------------------------------------------------------------ xuất nghiên cứu và xoá
def test_ghi_chu_khong_vao_xuat_nghien_cuu(pg):  # noqa: F811
    out = _goi(pg, _san(pg) + _them("c1", noi_dung="BI MAT"), "select public.xuat_nghien_cuu('%s')::text;" % TD)
    assert "BI MAT" not in out[0]


def test_xoa_truong_xoa_ho_so(pg):  # noqa: F811
    rc, out, err = pg.psql("select confdeltype from pg_constraint where conrelid = 'public.club_goc'::regclass and contype = 'f';")
    assert rc == 0, err
    assert out == "c"
