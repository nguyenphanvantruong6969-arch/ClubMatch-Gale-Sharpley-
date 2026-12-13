# -*- coding: utf-8 -*-
"""B2: bien nhan khi nop, nhac han 48 gio / 6 gio (tao luoi khi doc + cron), chuong thong bao, hang doi email trong han muc.

Fixture W2 + W3: hoc ky TO (O1) dang OPEN, chua co han dong. s1, s2 da nop; s4 co ban nhap; s5 chua dang ky; s3 thuoc O2.
Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_w3_l4 import _ngay

HAN_5H = "update public.term set closes_at = now() + interval '5 hours' where id = '%s';" % G["TO"]
HAN_30H = "update public.term set closes_at = now() + interval '30 hours' where id = '%s';" % G["TO"]
HAN_72H = "update public.term set closes_at = now() + interval '72 hours' where id = '%s';" % G["TO"]
DEM = "select coalesce(string_agg(kind, ',' order by kind), '-') from public.notification where user_id = '%s';"
TAO = "do $$ begin perform app.tao_nhac_han(null); end $$;"


def _rpc(pg, actor, call, pre_su="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre_su, "select %s::text;" % call + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def _dich_vu(pg, pre_su, body):  # noqa: F811
    """pre_su voi quyen chu so huu, roi body voi vai service_role (khong co JWT, nhu route cron)."""
    return pg.psql("begin; %s set local role service_role; %s rollback;" % (pre_su, body))


def _luu(ngay, nop):
    return "select public.luu_dang_ky('%s', '%s'::jsonb, %s);" % (G["TO"], json.dumps(ngay), "true" if nop else "false")


# ------------------------------------------------------------------ bien nhan
def test_nop_tao_mot_bien_nhan_va_luu_lai_thay_bien_nhan_cu(pg):  # noqa: F811
    ngay = _ngay(["L1", "L2"], ["F2"])
    rc, out, err = _as(pg, "s5", "", _luu(ngay, True) + _luu(_ngay(["L2", "L1"], ["F2"]), False)
                       + "select payload ->> 'version', payload ->> 'term_name', payload ->> 'term_id' from public.notification "
                         "where kind = 'bien_nhan_nop';")
    assert rc == 0, err
    dong = [d for d in out.splitlines() if "|" in d]
    assert len(dong) == 1                                 # chi giu bien nhan moi nhat
    phien, ten, term = dong[0].split("|")
    assert int(phien) == 2 and ten == "Open" and term == G["TO"]


def test_luu_nhap_khong_tao_bien_nhan(pg):  # noqa: F811
    rc, out, err = _as(pg, "s5", "", _luu(_ngay(["L1"]), False) + DEM % U["s5"])
    assert rc == 0, err
    assert out.splitlines()[-1] == "-"


def test_ghi_cua_he_thong_khong_tao_bien_nhan(pg):  # noqa: F811
    # nhap lieu bang quyen chu so huu (khong JWT) chuyen s4 sang da nop: khong co bien nhan
    rc, out, err = pg.psql("begin; update public.registration set status = 'submitted' where id = '%s'; %s rollback;"
                           % (G["r4"], DEM % U["s4"]))
    assert rc == 0, err
    assert out.splitlines()[-1] == "-"


# ------------------------------------------------------------------ nhac han (tao luoi khi doc)
def test_nhac_6_gio_cho_hoc_sinh_chua_nop_va_khong_lap(pg):  # noqa: F811
    kq, sau = _rpc(pg, "s4", "public.thong_bao_cua_toi(10)", pre_su=HAN_5H,
                   sau="select public.thong_bao_cua_toi(10); " + DEM % U["s4"])
    assert kq["ok"] and kq["data"]["chua_doc"] == 1
    muc = kq["data"]["muc"][0]
    assert muc["kind"] == "nhac_han_6h" and muc["term_name"] == "Open" and muc["read_at"] is None
    assert sau[-1] == "nhac_han_6h"                       # goi lan hai khong tao them


def test_nhac_48_gio_va_khong_nhac_khi_con_xa_hoac_da_nop(pg):  # noqa: F811
    kq, _ = _rpc(pg, "s5", "public.thong_bao_cua_toi(10)", pre_su=HAN_30H)
    assert [m["kind"] for m in kq["data"]["muc"]] == ["nhac_han_48h"]
    kq, _ = _rpc(pg, "s5", "public.thong_bao_cua_toi(10)", pre_su=HAN_72H)
    assert kq["data"]["chua_doc"] == 0
    kq, _ = _rpc(pg, "s1", "public.thong_bao_cua_toi(10)", pre_su=HAN_5H)   # s1 da nop (chi con nt1 cua W2)
    assert not [m for m in kq["data"]["muc"] if m["kind"].startswith("nhac_han")]


def test_hoc_ky_khong_OPEN_hoac_da_qua_han_khong_nhac(pg):  # noqa: F811
    pre = "update public.term set closes_at = now() - interval '1 hour' where id = '%s';" % G["TO"]
    kq, _ = _rpc(pg, "s4", "public.thong_bao_cua_toi(10)", pre_su=pre)
    assert kq["data"]["chua_doc"] == 0
    pre = "update public.term set closes_at = now() + interval '2 hours' where id = '%s';" % G["TC"]
    kq, _ = _rpc(pg, "s4", "public.thong_bao_cua_toi(10)", pre_su=pre)
    assert kq["data"]["chua_doc"] == 0


def test_gioi_han_0_chi_dem(pg):  # noqa: F811
    kq, _ = _rpc(pg, "s4", "public.thong_bao_cua_toi(0)", pre_su=HAN_5H)
    assert kq["data"] == {"chua_doc": 1, "muc": []}


def test_che_do_chi_doc_khong_tao_va_khong_loi(pg):  # noqa: F811
    pre = HAN_5H + "update public.app_setting set read_only = true;"
    kq, _ = _rpc(pg, "s4", "public.thong_bao_cua_toi(10)", pre_su=pre)
    assert kq["ok"] and kq["data"]["chua_doc"] == 0


def test_chua_dang_nhap(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; set local role authenticated; select public.thong_bao_cua_toi(5)::text; rollback;")
    assert rc == 0, err
    assert json.loads(out)["errors"][0]["code"] == "khong_dang_nhap"


def test_anonymous_khong_goi_duoc(pg):  # noqa: F811
    for ham in ("public.thong_bao_cua_toi(5)", "public.danh_dau_da_doc(null)", "public.quet_nhac_han()",
                "public.lay_thu_can_gui(10)", "public.tra_lai_thu('{}'::uuid[])"):
        rc, _, err = pg.as_actor("anon", "select %s;" % ham)
        assert rc != 0 and "permission denied" in err, ham


def test_nguoi_dung_khong_goi_duoc_ham_hang_doi(pg):  # noqa: F811
    for ham in ("public.quet_nhac_han()", "public.lay_thu_can_gui(10)", "public.tra_lai_thu('{}'::uuid[])"):
        rc, _, err = _as(pg, "a1", "", "select %s;" % ham)
        assert rc != 0 and "permission denied" in err, ham


# ------------------------------------------------------------------ danh dau da doc
def test_danh_dau_mot_hoac_tat_ca_chi_cua_minh(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", """
        select public.danh_dau_da_doc('%(n2)s')::text;
        select count(*) from public.notification where id = '%(n2)s' and read_at is null;
        select public.danh_dau_da_doc(null)::text;""" % dict(n2=_not2()))
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["data"]["da_doc"] == 0          # thong bao cua s2: khong dung toi
    assert json.loads(dong[2])["data"]["da_doc"] == 1          # nt1 cua s1
    rc, out, _ = pg.psql("select count(*) from public.notification where id = '%s' and read_at is null;" % _not2())
    assert out == "1"


def _not2():
    from test_w2_rls import NOT2
    return NOT2


# ------------------------------------------------------------------ hang doi email (service_role)
XAC_MINH = "update neon_auth.\"user\" set \"emailVerified\" = true; delete from public.email_quota;"


def test_cron_tao_nhac_cho_moi_hoc_sinh_chua_nop(pg):  # noqa: F811
    rc, out, err = _dich_vu(pg, HAN_5H, "select public.quet_nhac_han(); select public.quet_nhac_han();"
                            "reset role; select string_agg(m.student_code, ',' order by m.student_code) from public.notification n "
                            "join public.membership m on m.user_id = n.user_id and m.role = 'student' where n.kind = 'nhac_han_6h';")
    assert rc == 0, err
    dong = out.splitlines()
    assert dong[0] == "2" and dong[1] == "0" and dong[2] == "S004,S005"


def test_lay_thu_trong_han_muc_va_danh_dau(pg):  # noqa: F811
    rc, out, err = _dich_vu(pg, HAN_5H + XAC_MINH,
                            "select public.quet_nhac_han(); select public.lay_thu_can_gui(1)::text; select public.lay_thu_can_gui(1)::text;"
                            "select public.lay_thu_can_gui(5)::text; reset role;"
                            "select sent from public.email_quota where day = (now() at time zone 'utc')::date;"
                            "select count(*) from public.notification where emailed_at is not null;")
    assert rc == 0, err
    dong = out.splitlines()
    l1, l2, l3 = json.loads(dong[1]), json.loads(dong[2]), json.loads(dong[3])
    assert len(l1) == 1 and l2 == [] and len(l3) == 1          # tran 1 thu/ngay -> lan hai rong; tran 5 -> con 1 thu
    th = l1[0]
    assert th["kind"] == "nhac_han_6h" and th["email"].endswith("@t.test") and th["term_name"] == "Open"
    assert th["org_slug"] and th["closes_at"]
    assert dong[4] == "2" and dong[5] == "2"


def test_khong_gui_khi_da_doc_chua_xac_minh_hoac_da_nop(pg):  # noqa: F811
    pre = HAN_5H + XAC_MINH + TAO + (
        "update public.notification set read_at = now() where user_id = '%s';" % U["s4"]) + (
        "update public.registration set status = 'submitted' where id = '%s';" % G["r4"])
    # s4 da doc (va da nop), s5 chua xac minh email
    pre += "update neon_auth.\"user\" set \"emailVerified\" = false where id = '%s';" % U["s5"]
    rc, out, err = _dich_vu(pg, pre, "select public.lay_thu_can_gui(50)::text;")
    assert rc == 0, err
    assert json.loads(out) == []


def test_nhac_48_gio_cho_3_gio_truoc_khi_gui(pg):  # noqa: F811
    pre = HAN_30H + XAC_MINH + TAO
    rc, out, err = _dich_vu(pg, pre, "select public.lay_thu_can_gui(50)::text;")
    assert rc == 0, err
    assert json.loads(out) == []
    pre += "update public.notification set created_at = now() - interval '4 hours' where kind = 'nhac_han_48h';"
    rc, out, err = _dich_vu(pg, pre, "select public.lay_thu_can_gui(50)::text;")
    assert rc == 0, err
    assert {t["kind"] for t in json.loads(out)} == {"nhac_han_48h"} and len(json.loads(out)) == 2


def test_tra_lai_thu_bo_danh_dau_va_tra_han_muc(pg):  # noqa: F811
    rc, out, err = _dich_vu(pg, HAN_5H + XAC_MINH,
                            "select public.quet_nhac_han();"
                            "select public.tra_lai_thu(array(select (x ->> 'id')::uuid from jsonb_array_elements(public.lay_thu_can_gui(10)) x));"
                            "reset role; select sent from public.email_quota where day = (now() at time zone 'utc')::date;"
                            "select count(*) from public.notification where emailed_at is not null;")
    assert rc == 0, err
    dong = out.splitlines()
    assert dong[1:] == ["2", "0", "0"]


def test_che_do_chi_doc_khong_lay_thu(pg):  # noqa: F811
    pre = HAN_5H + XAC_MINH + TAO + "update public.app_setting set read_only = true;"
    rc, out, err = _dich_vu(pg, pre, "select public.lay_thu_can_gui(50)::text; select public.quet_nhac_han();")
    assert rc == 0, err
    assert out.splitlines() == ["[]", "0"]


def test_tran_khong_vuot_100(pg):  # noqa: F811
    pre = HAN_5H + XAC_MINH + "insert into public.email_quota (day, sent) values ((now() at time zone 'utc')::date, 99);"
    rc, out, err = _dich_vu(pg, pre, "select public.quet_nhac_han(); select public.lay_thu_can_gui(100000)::text;")
    assert rc == 0, err
    assert len(json.loads(out.splitlines()[1])) == 1


@pytest.mark.parametrize("xin", [101, 300, 5000])
def test_tran_cung_100_thu_moi_ngay(pg, xin):  # noqa: F811
    """Da gui 100 thu hom nay: xin bao nhieu cung khong lay them (chua 200 thu Brevo cho ma dang nhap)."""
    pre = HAN_5H + XAC_MINH + "insert into public.email_quota (day, sent) values ((now() at time zone 'utc')::date, 100);"
    rc, out, err = _dich_vu(pg, pre, "select public.quet_nhac_han(); select public.lay_thu_can_gui(%d)::text;" % xin)
    assert rc == 0, err
    assert json.loads(out.splitlines()[-1]) == []

