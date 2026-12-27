# -*- coding: utf-8 -*-
"""PK1 lô 2: app.uid() đòi bước hai khi trường (hoặc nền tảng) đã bật. Dữ liệu MÔ PHỎNG, mọi lần thử bị huỷ.

Fixture W2: a1 quản trị O1, c1 giáo viên CLB O1, s1 học sinh O1, a2 quản trị O2, z1 quản trị nền tảng.
"""
import hashlib
import json

import pytest

from test_w2_rls import ORG1, ORG2, U, pg  # noqa: F401

BC = "bang-chung-cua-c1-phien-1"
PHIEN = hashlib.sha256(BC.encode()).hexdigest()
BAT = "insert into public.passkey_truong (org_id, bat) values ('%s', true); " % ORG1


def _ghi(user, bang_chung=BC, han="1 hour"):
    return ("insert into public.passkey_bang_chung (ban_bam, user_id, het_luc) values "
            "(sha256(convert_to('%s','UTF8')), '%s', now() + interval '%s'); " % (bang_chung, U[user], han))


def _nhu(user, tieu_de=None):
    h = "" if tieu_de is None else "set local request.headers = '%s'; " % json.dumps({"x-cm-buoc-hai": tieu_de})
    return "set local role authenticated; set local request.jwt.claim.sub = '%s'; %s" % (U[user], h)


def _chay(pg, truoc, vai, sql):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s %s rollback;" % (truoc, vai, sql))
    assert rc == 0, err
    return out


def _uid(pg, truoc, user, tieu_de=None):  # noqa: F811
    """uid mà CSDL thấy, hoặc "bi_giu" khi lượt gọi bị từ chối vì thiếu bước hai."""
    rc, out, err = pg.psql("begin; %s %s select coalesce(app.uid()::text, 'khong_ai'); rollback;" % (truoc, _nhu(user, tieu_de)))
    if rc != 0:
        assert "can_buoc_hai" in err, err
        return "bi_giu"
    return out


@pytest.mark.parametrize("user", ["a1", "c1", "s1", "a2", "z1", "o1"])
def test_cong_tac_tat_thi_uid_nhu_cu(pg, user):  # noqa: F811
    for tieu_de in (None, "", "bat-ky"):
        assert _uid(pg, "", user, tieu_de) == U[user]
    assert _uid(pg, "insert into public.passkey_truong (org_id, bat) values ('%s', false);" % ORG1, user) == U[user]


@pytest.mark.parametrize("ten, truoc, tieu_de", [
    ("khong tieu de", "", None),
    ("tieu de sai", _ghi("c1"), "sai"),
    ("tieu de rong", _ghi("c1"), ""),
    ("gui ban bam thay vi bang chung", _ghi("c1"), PHIEN),
    ("het han", _ghi("c1", han="-1 second"), BC),
    ("cua nguoi khac", _ghi("a1"), BC),
    ("cua phien khac", _ghi("c1", "phien-2"), BC),
    ("sau dang xuat", _ghi("c1") + "select app.pk_xoa_bang_chung('%s','%s');" % (U["c1"], PHIEN), BC),
])
def test_can_bo_truong_da_bat_khong_co_bang_chung_dung(pg, ten, truoc, tieu_de):  # noqa: F811
    ra = _uid(pg, BAT + truoc, "c1", tieu_de)
    assert ra == "bi_giu", ten


def test_dung_bang_chung_thi_la_chinh_minh(pg):  # noqa: F811
    assert _uid(pg, BAT + _ghi("c1"), "c1", BC) == U["c1"]


def test_hoc_sinh_va_truong_chua_bat_khong_doi(pg):  # noqa: F811
    assert _uid(pg, BAT, "s1") == U["s1"]
    assert _uid(pg, BAT, "a2") == U["a2"]
    assert _uid(pg, BAT, "z1") == U["z1"]


def test_vua_hoc_sinh_truong_nay_vua_can_bo_truong_kia(pg):  # noqa: F811
    them = "insert into public.membership (org_id, user_id, role, status) values ('%s', '%s', 'homeroom', 'active'); " % (ORG1, U["s1"])
    them += "insert into public.membership (org_id, user_id, role, status, student_code) values ('%s', '%s', 'student', 'active', 'X9'); " % (ORG2, U["s1"])
    assert _uid(pg, them + BAT, "s1") == "bi_giu"
    assert _uid(pg, them + BAT + _ghi("s1", "cua-s1"), "s1", "cua-s1") == U["s1"]


def test_quan_tri_nen_tang_co_cong_tac_rieng(pg):  # noqa: F811
    bat = "update public.app_setting set pk_bat_pa = true; "
    assert _uid(pg, bat, "z1") == "bi_giu"
    assert _uid(pg, bat + _ghi("z1", "pa"), "z1", "pa") == U["z1"]
    assert _uid(pg, bat, "c1") == U["c1"]


def test_may_chu_va_khach_van_la_khong_co_nguoi(pg):  # noqa: F811
    for vai in ("service_role", "anonymous"):
        assert _chay(pg, BAT, "set local role %s;" % vai, "select coalesce(app.uid()::text, 'khong_ai');") == "khong_ai"


def test_nguoi_bi_giu_khong_doc_khong_ghi_hon_nguoi_la(pg):  # noqa: F811
    """Mọi bảng public: giáo viên bị giữ hoặc bị từ chối, hoặc đọc không hơn người đăng nhập không thuộc trường nào (o1)."""
    rc, bang, err = pg.psql("select tablename from pg_tables where schemaname = 'public' order by 1;")
    assert rc == 0, err
    hon, bi_giu = [], 0
    for ten in bang.split():
        rc2, out, err2 = pg.psql("begin; %s %s select count(*) from public.%s; rollback;" % (BAT, _nhu("c1"), ten))
        if rc2 != 0:
            bi_giu += "can_buoc_hai" in err2
            continue
        rc3, out_o1, _ = pg.psql("begin; %s %s select count(*) from public.%s; rollback;" % (BAT, _nhu("o1"), ten))
        if int(out) > (int(out_o1) if rc3 == 0 and out_o1 else 0):
            hon.append(ten)
    assert hon == [] and bi_giu > 10


@pytest.mark.parametrize("goi", [
    "select app.cung_truong('%s')" % ORG2,
    "select public.has_role('%s', array['club_staff'])" % ORG1,
    "update public.profile set full_name = 'x' where user_id = '%s'" % U["c1"],
])
def test_ham_va_lenh_ghi_tu_choi_nguoi_bi_giu(pg, goi):  # noqa: F811
    rc, _, err = pg.psql("begin; %s %s %s; rollback;" % (BAT, _nhu("c1"), goi))
    assert rc != 0 and "can_buoc_hai" in err


def test_bang_chung_dung_thi_lam_viec_nhu_truoc(pg):  # noqa: F811
    goi = "select public.has_role('%s', array['club_staff'])::text;" % ORG1
    assert _chay(pg, BAT + _ghi("c1"), _nhu("c1", BC), goi) == "true"


def test_danh_sach_dong_ham_doc_token_va_tieu_de(pg):  # noqa: F811
    def ds(dk):
        rc, out, err = pg.psql("select coalesce(string_agg(n.nspname || '.' || p.proname, ' ' order by 1), '') from pg_proc p "
                               "join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'app') and %s;" % dk)
        assert rc == 0, err
        return sorted(out.split())

    assert ds("p.prosrc ~* 'request\\.jwt'") == ["app.uid"]
    assert ds("p.prosrc ~* 'request\\.headers'") == ["app.uid"]
    rc, out, err = pg.psql("select count(*) from pg_policies where coalesce(qual,'') || coalesce(with_check,'') ~* "
                           "'request\\.|auth\\.';")
    assert rc == 0 and out == "0", err


def _sv(pg, *lenh, truoc=""):  # noqa: F811
    out = _chay(pg, truoc, "set local role service_role;", " ".join(lenh))
    return [json.loads(d) for d in out.splitlines() if d.startswith("{")]


def _ma(kq):
    return None if kq["ok"] else kq["errors"][0]["code"]


def _them(user, cred, phien=PHIEN):
    return "select app.pk_them_khoa('%s','%s','%s','cHVi',0,'dong_bo','{}','may')::text;" % (U[user], phien, cred)


def _bat(user, org, bat="true", phien=PHIEN):
    return "select app.pk_bat_truong('%s','%s','%s',%s)::text;" % (U[user], phien, org, bat)


def test_bat_truong_doi_quan_tri_phien_xac_nhan_va_duong_du_phong(pg):  # noqa: F811
    r = _sv(pg, _them("a1", "c" * 20), _bat("a1", ORG1, phien="00" * 32), _bat("a1", ORG1), _bat("a1", ORG2),
            _them("a1", "d" * 20), _bat("a1", ORG1), _bat("a1", ORG1, "false"))
    assert [_ma(x) for x in r] == [None, "pk_can_xac_nhan", "pk_can_du_phong", "khong_du_quyen", None, None, None]
    r = _sv(pg, _them("a1", "c" * 20), "select app.pk_tao_ma('%s','%s',array['%s'])::text;" % (U["a1"], PHIEN, "aa" * 32),
            _bat("a1", ORG1))
    assert [_ma(x) for x in r] == [None, None, None]
    r = _sv(pg, _them("c1", "e" * 20), _bat("c1", ORG1))
    assert _ma(r[1]) == "khong_du_quyen"


def test_truong_da_bat_khong_tu_them_khoa_dau_va_khong_go_khoa_cuoi(pg):  # noqa: F811
    (r,) = _sv(pg, _them("c1", "f" * 20), truoc=BAT)
    assert _ma(r) == "pk_can_ma_dang_ky"
    go = "select app.pk_go_khoa('%s','%s',id)::text from public.passkey;" % (U["c1"], PHIEN)
    r = _sv(pg, _them("c1", "f" * 20), "reset role;", BAT, "set local role service_role;", go)
    assert _ma(r[1]) == "pk_khoa_cuoi"


def test_trang_thai_cho_biet_bat_buoc(pg):  # noqa: F811
    hoi = "select app.pk_trang_thai('%s','%s')::text;" % (U["c1"], PHIEN)
    assert _sv(pg, hoi)[0]["data"]["bat_buoc"] is False
    d = _sv(pg, hoi, truoc=BAT + _ghi("c1"))[0]["data"]
    assert d["bat_buoc"] is True and d["da_xac_nhan"] is True


@pytest.mark.parametrize("vai", ["c1", "a1", "z1"])
def test_vai_api_khong_tu_bat_hay_tat_duoc(pg, vai):  # noqa: F811
    for lenh in ("select * from public.passkey_truong", "update public.app_setting set pk_bat_pa = false",
                 _bat(vai, ORG1).rstrip(";"), "select app.can_buoc_hai('%s')" % U[vai]):
        rc, _, err = pg.as_actor(vai, lenh + ";")
        assert rc != 0 and "permission denied" in err, lenh
