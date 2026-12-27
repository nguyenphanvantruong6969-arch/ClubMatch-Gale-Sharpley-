# -*- coding: utf-8 -*-
"""XT1: học sinh xem trước câu lạc bộ và đánh dấu RIÊNG TƯ.

Fixture W3: TP = PRECHECK (cp Tuyển chọn chưa duyệt), TO = OPEN, T2 = OPEN của trường O2. Thêm P1 (c1 phụ trách), P2 (không ai).
Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json
import os

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma  # noqa: F401
from test_w2_rls import MIGRATIONS, ORG1, ORG2, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TP, TO, TS, T2 = G["TP"], G["TO"], G["TS"], G["T2"]
P1 = "00000000-0000-0000-0000-0000000fa001"
P2 = "00000000-0000-0000-0000-0000000fa002"
TEP = next(p for p in MIGRATIONS if os.path.basename(p).endswith("_xt1_xem_truoc_clb.sql"))

# Chỉ còn TP (PRECHECK) là học kỳ ứng viên của O1: TO chuyển sang CLOSED.
NEN_XT = (
    "insert into public.club (id, term_id, day_id, name, description, type, capacity, room_capacity, approved, setup_answers, created_by) values "
    "('%s', '%s', '%s', 'P1', 'Mo ta P1', 'LIMITED', 5, 30, true, '{\"ly_do_gioi_han\":\"BIMAT\"}', '%s'), "
    "('%s', '%s', '%s', 'P2', '', 'LIMITED', 5, null, true, '{}', '%s'); " % (P1, TP, G["dP"], U["a1"], P2, TP, G["dP"], U["a1"])
    + "insert into public.club_staff (club_id, user_id) values ('%s', '%s'); " % (P1, U["c1"])
    + "update public.term set phase = 'CLOSED' where id = '%s'; " % TO
)


def _pha(pha, term=TP):
    return "update public.term set phase = '%s' where id = '%s'; " % (pha, term)


def _jwt(actor, sql):
    return "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $x$; " % (U[actor], sql)


def _bat(term=TP, actor="a1", bat="true"):
    return _jwt(actor, "perform public.dat_xem_truoc('%s', %s);" % (term, bat))


def _dau(club=P1, actor="s1", on="true"):
    return _jwt(actor, "perform public.danh_dau_clb('%s', %s);" % (club, on))


SAN = NEN_XT + _bat()


def _chay(pg, pre, body, actor="s1"):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _xem(pg, pre=SAN, actor="s1", org=ORG1):  # noqa: F811
    return json.loads(_chay(pg, pre, "select public.xem_truoc_clb('%s')::text;" % org, actor)[-1])


def _kq(pg, sql, pre=SAN, actor="s1"):  # noqa: F811
    return json.loads(_chay(pg, pre, "select (%s)::text;" % sql, actor)[-1])


def _ten(kq):
    return sorted(c["name"] for c in kq["data"]["clb"])


def _bi_tu_choi(pg, pre, body, actor):  # noqa: F811
    rc, _, err = _as(pg, actor, pre, body)
    return rc != 0 and "permission denied" in err


# ------------------------------------------------------------------ xem trước
def test_hoc_sinh_xem_truoc_o_precheck_khi_bat(pg):  # noqa: F811
    kq = _xem(pg)
    assert kq["ok"], kq
    d = kq["data"]
    assert d["term"]["id"] == TP and d["term"]["phase"] == "PRECHECK" and d["bat"] is True
    assert _ten(kq) == ["P1", "P2"]                  # cp chưa duyệt không hiện
    assert [b["label"] for b in d["buoi"]] == ["T2"]


def test_chi_cac_truong_an_toan(pg):  # noqa: F811
    d = _xem(pg)["data"]
    c = next(x for x in d["clb"] if x["name"] == "P1")
    assert set(c) == {"id", "day_id", "name", "type", "description", "capacity", "room_capacity",
                      "buoi_thuong_lam", "can_chuan_bi", "nguoi_phu_trach", "quan_tam", "chu_de"}
    assert set(d) == {"term", "bat", "buoi", "clb"}
    assert "BIMAT" not in json.dumps(d) and U["a1"] not in json.dumps(d) and U["c1"] not in json.dumps(d)
    assert c["description"] == "Mo ta P1" and c["capacity"] == 5 and c["room_capacity"] == 30 and c["quan_tam"] is False


@pytest.mark.parametrize("pre", [
    NEN_XT,                                          # chưa bật
    SAN + _bat(bat="false"),                         # bật rồi tắt
    NEN_XT + _bat() + _pha("SETUP"),                 # SETUP
    SAN + _pha("CLOSED"),
])
def test_khong_co_gi_de_xem(pg, pre):  # noqa: F811
    kq = _xem(pg, pre)
    assert kq == {"ok": True, "data": None, "errors": []}


def test_open_hien_ke_ca_khi_chua_bat(pg):  # noqa: F811
    kq = _xem(pg, "")
    assert kq["data"]["term"]["id"] == TO and kq["data"]["bat"] is False
    assert "SU" not in _ten(kq) and "L1" in _ten(kq)


def test_lay_hoc_ky_moi_nhat(pg):  # noqa: F811
    moi = SAN + _pha("OPEN", TO) + "update public.term set created_at = now() - interval '1 day' where id = '%s'; " % TO
    assert _xem(pg, moi)["data"]["term"]["id"] == TP
    cu = SAN + _pha("OPEN", TO) + "update public.term set created_at = now() + interval '1 day' where id = '%s'; " % TO
    assert _xem(pg, cu)["data"]["term"]["id"] == TO


@pytest.mark.parametrize("actor", ["p1", "c1", "a1", "a2", "s3", "o1", "x1", "z1"])
def test_vai_khac_khong_xem_duoc(pg, actor):  # noqa: F811
    assert _ma(_xem(pg, actor=actor)) == "khong_du_quyen"


def test_hoc_sinh_truong_khac_khong_xem_duoc(pg):  # noqa: F811
    assert _ma(_xem(pg, org=ORG2)) == "khong_du_quyen"


def test_hoc_sinh_da_roi_truong_khong_xem_duoc(pg):  # noqa: F811
    pre = SAN + "update public.membership set status = 'left' where user_id = '%s'; " % U["s1"]
    assert _ma(_xem(pg, pre)) == "khong_du_quyen"


@pytest.mark.parametrize("cau", [
    "select public.xem_truoc_clb('%s')" % ORG1,
    "select public.danh_dau_clb('%s', true)" % P1,
    "select public.dat_xem_truoc('%s', true)" % TP,
    "select public.luu_gioi_thieu_clb('%s', 'a', 'b', 'c', 'd')" % P1,
    "select count(*) from public.club_quan_tam",
    "select count(*) from public.club_gioi_thieu",
    "select count(*) from public.term_xem_truoc",
])
def test_an_danh_bi_tu_choi(pg, cau):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", cau + ";")
    assert rc != 0


def test_doc_truc_tiep_club_va_term_o_precheck_van_bi_chan(pg):  # noqa: F811
    out = _chay(pg, SAN, "select count(*) from public.term where id = '%s'; select count(*) from public.club where term_id = '%s';" % (TP, TP))
    assert out[-2:] == ["0", "0"]


# ------------------------------------------------------------------ đánh dấu
def test_danh_dau_va_bo_dau(pg):  # noqa: F811
    d = _xem(pg, SAN + _dau() + _dau())["data"]            # hai lần vẫn một dấu
    assert [c["name"] for c in d["clb"] if c["quan_tam"]] == ["P1"]
    d = _xem(pg, SAN + _dau() + _dau(on="false"))["data"]
    assert not any(c["quan_tam"] for c in d["clb"])
    assert _kq(pg, "public.danh_dau_clb('%s', true)" % P1)["ok"]


def test_hoc_sinh_khac_khong_thay_dau(pg):  # noqa: F811
    d = _xem(pg, SAN + _dau(actor="s1"), actor="s2")["data"]
    assert not any(c["quan_tam"] for c in d["clb"])


@pytest.mark.parametrize("actor", ["s1", "s2", "a1", "c1", "p1", "z1"])
def test_khong_ai_doc_thang_bang_dau(pg, actor):  # noqa: F811
    assert _bi_tu_choi(pg, SAN + _dau(), "select * from public.club_quan_tam;", actor)


@pytest.mark.parametrize("cau", [
    "insert into public.club_quan_tam (membership_id, club_id) select id, '%s' from public.membership limit 1;" % P1,
    "delete from public.club_quan_tam;",
])
def test_khong_ghi_thang_bang_dau(pg, cau):  # noqa: F811
    assert _bi_tu_choi(pg, SAN, cau, "s1")


@pytest.mark.parametrize("club,pre,actor", [
    (P1, NEN_XT, "s1"),                                      # chưa bật
    (P1, NEN_XT + _bat() + _pha("SETUP"), "s1"),
    (P1, SAN + _pha("CLOSED"), "s1"),
    (G["cp"], SAN, "s1"),                                    # chưa duyệt
    (G["L3"], SAN, "s1"),                                    # trường khác
    (P1, SAN, "s3"),
    (P1, SAN, "p1"),
    (P1, SAN, "c1"),
    (P1, SAN, "a1"),
])
def test_danh_dau_bi_tu_choi(pg, club, pre, actor):  # noqa: F811
    assert _ma(_kq(pg, "public.danh_dau_clb('%s', true)" % club, pre, actor)) == "khong_du_quyen"


def test_danh_dau_khi_open_khong_can_cong_tac(pg):  # noqa: F811
    assert _kq(pg, "public.danh_dau_clb('%s', true)" % G["L1"], "")["ok"]


def test_dau_khong_vao_nhat_ky(pg):  # noqa: F811
    out = _chay(pg, SAN, "select count(*) from public.audit_log; select public.danh_dau_clb('%s', true)::text; "
                         "select count(*) from public.audit_log;" % P1, actor="s1")
    assert out[0] == out[2]
    out = _chay(pg, SAN + _dau(), "reset role; select count(*) from public.audit_log where entity = 'club_quan_tam' "
                                  "or coalesce(after::text, '') like '%quan_tam%';")
    assert out[-1] == "0"


def test_dau_khong_cham_nguyen_vong_huy_chuong_phieu(pg):  # noqa: F811
    dem = ("reset role; select (select count(*) from public.registration) || ':' || (select count(*) from public.preference) "
           "|| ':' || (select count(*) from public.medal);")
    assert _chay(pg, SAN, dem) == _chay(pg, SAN + _dau(), dem)


def test_xoa_hoc_sinh_xoa_dau(pg):  # noqa: F811
    pre = SAN + _dau()
    out = _chay(pg, pre, "reset role; select count(*) from public.club_quan_tam; "
                         "delete from public.membership where user_id = '%s' and role = 'student'; "
                         "select count(*) from public.club_quan_tam;" % U["s1"])
    assert out[-2:] == ["1", "0"]


def test_xoa_clb_xoa_dau_va_gioi_thieu(pg):  # noqa: F811
    pre = SAN + _dau() + _jwt("c1", "perform public.luu_gioi_thieu_clb('%s', '', 'x', '', '');" % P1)
    out = _chay(pg, pre, "reset role; delete from public.club where id = '%s'; "
                         "select (select count(*) from public.club_quan_tam) || ':' || (select count(*) from public.club_gioi_thieu);" % P1)
    assert out[-1] == "0:0"


# ------------------------------------------------------------------ giới thiệu
def _luu(club=P1, mo="Mo ta moi", buoi="Choi co", can="Mang vo", nguoi="Co Lan"):
    return "public.luu_gioi_thieu_clb('%s', '%s', '%s', '%s', '%s')" % (club, mo, buoi, can, nguoi)


@pytest.mark.parametrize("actor", ["c1", "a1"])
def test_nguoi_phu_trach_va_admin_ghi_duoc(pg, actor):  # noqa: F811
    pre = SAN + _jwt(actor, "perform %s;" % _luu())
    c = next(x for x in _xem(pg, pre)["data"]["clb"] if x["name"] == "P1")
    assert (c["description"], c["buoi_thuong_lam"], c["can_chuan_bi"], c["nguoi_phu_trach"]) == ("Mo ta moi", "Choi co", "Mang vo", "Co Lan")
    out = _chay(pg, pre, "reset role; select count(*) from public.audit_log where action = 'luu_gioi_thieu_clb' and entity_id = '%s';" % P1)
    assert out[-1] == "1"


def test_mo_ta_null_giu_nguyen(pg):  # noqa: F811
    pre = SAN + _jwt("c1", "perform public.luu_gioi_thieu_clb('%s', null, 'x', '', '');" % P1)
    assert next(x for x in _xem(pg, pre)["data"]["clb"] if x["name"] == "P1")["description"] == "Mo ta P1"


@pytest.mark.parametrize("pha", ["SETUP", "OPEN", "CLOSED", "PUBLISHED", "MONITORING"])
def test_ghi_duoc_o_moi_giai_doan_truoc_luu_tru(pg, pha):  # noqa: F811
    assert _kq(pg, _luu(), SAN + _pha(pha), "c1")["ok"]


def test_luu_tru_khong_ghi_duoc(pg):  # noqa: F811
    assert _ma(_kq(pg, _luu(), SAN + _pha("ARCHIVED"), "c1")) == "hoc_ky_da_luu_tru"
    assert _ma(_kq(pg, "public.dat_xem_truoc('%s', true)" % TP, SAN + _pha("ARCHIVED"), "a1")) == "hoc_ky_da_luu_tru"


@pytest.mark.parametrize("club,actor", [(P2, "c1"), (P1, "s1"), (P1, "p1"), (P1, "a2"), (G["L3"], "c1"), (P1, "o1")])
def test_nguoi_khac_khong_ghi_duoc_gioi_thieu(pg, club, actor):  # noqa: F811
    assert _ma(_kq(pg, _luu(club), SAN, actor)) == "khong_du_quyen"


@pytest.mark.parametrize("kw", [dict(mo="x" * 501), dict(buoi="x" * 501), dict(can="x" * 301), dict(nguoi="x" * 101)])
def test_gioi_han_do_dai(pg, kw):  # noqa: F811
    assert _ma(_kq(pg, _luu(**kw), SAN, "c1")) == "du_lieu_sai"


@pytest.mark.parametrize("actor,dem", [("a1", "1"), ("c1", "1"), ("s1", "0"), ("p1", "0"), ("a2", "0")])
def test_doc_thang_gioi_thieu_chi_nguoi_quan_ly(pg, actor, dem):  # noqa: F811
    pre = SAN + _jwt("c1", "perform %s;" % _luu())
    assert _chay(pg, pre, "select count(*) from public.club_gioi_thieu;", actor)[-1] == dem


def test_khong_ghi_thang_gioi_thieu_va_cong_tac(pg):  # noqa: F811
    assert _bi_tu_choi(pg, SAN, "insert into public.club_gioi_thieu (club_id) values ('%s');" % P1, "c1")
    assert _bi_tu_choi(pg, SAN, "update public.term_xem_truoc set bat = false;", "a1")


# ------------------------------------------------------------------ công tắc
@pytest.mark.parametrize("actor", ["c1", "s1", "p1", "a2", "o1"])
def test_chi_admin_truong_bat_duoc(pg, actor):  # noqa: F811
    assert _ma(_kq(pg, "public.dat_xem_truoc('%s', true)" % TP, NEN_XT, actor)) == "khong_du_quyen"


@pytest.mark.parametrize("actor,dem", [("a1", "1"), ("c1", "0"), ("s1", "0"), ("a2", "0")])
def test_doc_cong_tac_chi_admin(pg, actor, dem):  # noqa: F811
    assert _chay(pg, SAN, "select count(*) from public.term_xem_truoc;", actor)[-1] == dem


def test_bat_tat_co_nhat_ky(pg):  # noqa: F811
    out = _chay(pg, SAN + _bat(bat="false"), "reset role; select count(*) from public.audit_log where action = 'dat_xem_truoc' and entity_id = '%s';" % TP)
    assert out[-1] == "2"


# ------------------------------------------------------------------ chỉ đọc, sao chép, chạy lại
@pytest.mark.parametrize("sql,actor", [
    ("public.dat_xem_truoc('%s', true)" % TP, "a1"),
    ("public.danh_dau_clb('%s', true)" % P1, "s1"),
    (_luu(), "c1"),
])
def test_che_do_chi_doc(pg, sql, actor):  # noqa: F811
    assert _ma(_kq(pg, sql, SAN + BAT_CHI_DOC, actor)) == "che_do_chi_doc"


def test_sao_chep_chep_gioi_thieu_khong_chep_dau_va_cong_tac(pg):  # noqa: F811
    pre = (SAN + _jwt("c1", "perform %s;" % _luu()) + _dau()
           + _jwt("a1", "perform public.sao_chep_hoc_ky('%s', 'HK sau');" % TP))
    out = _chay(pg, pre, "reset role; "
                "select g.buoi_thuong_lam || '/' || g.can_chuan_bi || '/' || g.nguoi_phu_trach from public.club_gioi_thieu g "
                "join public.club c on c.id = g.club_id join public.term t on t.id = c.term_id where t.name = 'HK sau'; "
                "select count(*) from public.club_quan_tam q join public.club c on c.id = q.club_id join public.term t on t.id = c.term_id "
                "where t.name = 'HK sau'; "
                "select count(*) from public.term_xem_truoc x join public.term t on t.id = x.term_id where t.name = 'HK sau';")
    assert out[-3:] == ["Choi co/Mang vo/Co Lan", "0", "0"]


def test_chay_lai_migration_khong_doi_gi(pg):  # noqa: F811
    sql = open(TEP, encoding="utf-8").read()
    dem = "reset role; select (select count(*) from public.club_gioi_thieu) || ':' || (select count(*) from public.club_quan_tam) || ':' || (select count(*) from public.term_xem_truoc);"
    pre = SAN + _dau() + _jwt("c1", "perform %s;" % _luu())
    truoc = _chay(pg, pre, dem)
    rc, out, err = pg.psql("begin; %s %s %s %s rollback;" % (pre, sql, sql, dem.replace("reset role; ", "")), migration=True)
    assert rc == 0, err
    assert out.splitlines()[-1] == truoc[-1]
