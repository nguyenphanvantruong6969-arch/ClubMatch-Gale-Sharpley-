# -*- coding: utf-8 -*-
"""B1: giao vien chu nhiem xem tien do nop cua lop minh (tien_do_lop), admin gan lop (dat_lop_chu_nhiem,
danh_sach_chu_nhiem). Fixture W2 + W3 (hoc ky TO dang OPEN: s1 da nop, s4 nhap, s5 chua mo, s2 da nop) va them
h1 = giao vien chu nhiem active O1. Lop: s1, s4, s5 -> 10A1; s2 -> 10A2. Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401
from test_w3_rls import G, S4, S5, du_lieu_w3  # noqa: F401

H1 = "00000000-0000-0000-0000-0000000000b1"
U["h1"] = H1

GAN = "insert into public.homeroom_class (org_id, user_id, class_name) values ('%s', '%s', '10A1');" % (ORG1, H1)


@pytest.fixture(scope="module", autouse=True)
def du_lieu_b1(pg, du_lieu_w3):  # noqa: F811
    rc, _, err = pg.psql("""
        insert into auth.users (id, email) values ('%(h1)s', 'h1@t.test');
        insert into public.profile (user_id, full_name) values ('%(h1)s', 'Co chu nhiem');
        insert into public.membership (org_id, user_id, role, status) values ('%(o1)s', '%(h1)s', 'homeroom', 'active');
        update public.membership set class_name = '10A1' where org_id = '%(o1)s' and role = 'student' and user_id in ('%(s1)s', '%(s4)s', '%(s5)s');
        update public.membership set class_name = '10A2' where org_id = '%(o1)s' and role = 'student' and user_id = '%(s2)s';
        """ % dict(h1=H1, o1=ORG1, s1=U["s1"], s2=U["s2"], s4=S4, s5=S5))
    assert rc == 0, err


def _rpc(pg, actor, call, pre_su="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre_su, "select %s::text;" % call + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def _tien_do(term="TO"):
    return "public.tien_do_lop('%s')" % G[term]


# ------------------------------------------------------------------ tien do lop
def test_chu_nhiem_chi_thay_lop_minh(pg):  # noqa: F811
    kq, _ = _rpc(pg, "h1", _tien_do(), pre_su=GAN)
    assert kq["ok"], kq
    d = kq["data"]
    assert d["term"]["phase"] == "OPEN" and d["lop_duoc_gan"] == ["10A1"]
    assert d["lop"] == [{"lop": "10A1", "tong": 3, "da_nop": 1, "nhap": 1}]
    tt = [(h["ma"], h["trang_thai"]) for h in d["hoc_sinh"]]
    assert tt == [("S005", "chua"), ("S004", "nhap"), ("S001", "da_nop")]
    assert all(set(h) == {"lop", "ten", "ma", "trang_thai", "luc"} for h in d["hoc_sinh"])  # khong lo nguyen vong


def test_ten_hoc_sinh_lay_tu_danh_sach_khi_ho_so_trong(pg):  # noqa: F811
    pre = GAN + """
        update public.profile set full_name = '' where user_id = '%(s5)s';
        insert into public.roster_entry (org_id, email, full_name, claimed_by, claimed_at)
          values ('%(o1)s', 's5@t.test', 'Ten trong danh sach', '%(s5)s', now());""" % dict(s5=S5, o1=ORG1)
    kq, _ = _rpc(pg, "h1", _tien_do(), pre_su=pre)
    assert [h["ten"] for h in kq["data"]["hoc_sinh"] if h["ma"] == "S005"] == ["Ten trong danh sach"]


def test_chu_nhiem_chua_gan_lop(pg):  # noqa: F811
    kq, _ = _rpc(pg, "h1", _tien_do())
    assert not kq["ok"] and kq["errors"][0]["code"] == "chua_gan_lop"


@pytest.mark.parametrize("ai", ["s1", "c1", "a2", "o1", "p1"])
def test_nguoi_khac_khong_xem_duoc(pg, ai):  # noqa: F811
    kq, _ = _rpc(pg, ai, _tien_do(), pre_su=GAN)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"


def test_chu_nhiem_khong_xem_hoc_ky_truong_khac(pg):  # noqa: F811
    kq, _ = _rpc(pg, "h1", _tien_do("T2"), pre_su=GAN)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"


def test_hoc_ky_khong_ton_tai(pg):  # noqa: F811
    kq, _ = _rpc(pg, "h1", "public.tien_do_lop('00000000-0000-0000-0000-00000000dead')", pre_su=GAN)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_tim_thay"


def test_chu_nhiem_da_roi_truong_khong_xem_duoc(pg):  # noqa: F811
    pre = GAN + "update public.membership set status = 'left' where user_id = '%s' and role = 'homeroom';" % H1
    kq, _ = _rpc(pg, "h1", _tien_do(), pre_su=pre)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"


def test_admin_va_pa_thay_moi_lop(pg):  # noqa: F811
    for ai in ("a1", "z1"):
        kq, _ = _rpc(pg, ai, _tien_do())
        assert kq["ok"] and kq["data"]["lop_duoc_gan"] is None
        assert [x["lop"] for x in kq["data"]["lop"]] == ["10A1", "10A2"]


def test_chu_nhiem_van_khong_doc_thang_nguyen_vong(pg):  # noqa: F811
    rc, out, err = _as(pg, "h1", GAN, "select count(*) from public.preference; select count(*) from public.registration;")
    assert rc == 0, err
    assert out.split() == ["0", "0"]


# ------------------------------------------------------------------ gan lop
def test_admin_gan_lop_thay_ca_bo(pg):  # noqa: F811
    sau = ("select public.dat_lop_chu_nhiem('%s', '%s', array['10A2'])::text;"
           "reset role; select string_agg(class_name, ',' order by class_name) from public.homeroom_class where user_id = '%s';"
           "select count(*) from public.audit_log where action = 'dat_lop_chu_nhiem';") % (ORG1, H1, H1)
    kq, du = _rpc(pg, "a1", "public.dat_lop_chu_nhiem('%s', '%s', array[' 10A1 ', '10A1', '', '10B'])" % (ORG1, H1), sau=sau)
    assert kq["ok"] and kq["data"]["lop"] == ["10A1", "10B"]
    assert json.loads(du[0])["data"]["lop"] == ["10A2"]
    assert du[1:] == ["10A2", "2"]


def test_chi_admin_gan_lop(pg):  # noqa: F811
    for ai in ("h1", "a2", "s1", "c1"):
        kq, _ = _rpc(pg, ai, "public.dat_lop_chu_nhiem('%s', '%s', array['10A1'])" % (ORG1, H1))
        assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"


def test_chi_gan_cho_giao_vien_chu_nhiem_active(pg):  # noqa: F811
    kq, _ = _rpc(pg, "a1", "public.dat_lop_chu_nhiem('%s', '%s', array['10A1'])" % (ORG1, U["c1"]))
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_phai_chu_nhiem"


def test_qua_nhieu_lop_hoac_ten_qua_dai(pg):  # noqa: F811
    for arr in ("array(select 'L' || g from generate_series(1, 21) g)", "array['%s']" % ("x" * 65)):
        kq, _ = _rpc(pg, "a1", "public.dat_lop_chu_nhiem('%s', '%s', %s)" % (ORG1, H1, arr))
        assert not kq["ok"] and kq["errors"][0]["code"] == "lop_chu_nhiem_sai"


def test_rls_homeroom_class(pg):  # noqa: F811
    for ai, mong in (("h1", "1"), ("a1", "1"), ("z1", "1"), ("s1", "0"), ("a2", "0"), ("c1", "0")):
        rc, out, err = _as(pg, ai, GAN, "select count(*) from public.homeroom_class;")
        assert rc == 0, err
        assert out.strip() == mong, ai
    rc, _, err = _as(pg, "a1", "", GAN)
    assert rc != 0 and "permission denied" in err


def test_danh_sach_chu_nhiem(pg):  # noqa: F811
    kq, _ = _rpc(pg, "a1", "public.danh_sach_chu_nhiem('%s')" % ORG1, pre_su=GAN)
    assert kq["ok"] and kq["data"] == [{"user_id": H1, "ten": "Co chu nhiem", "email": "h1@t.test", "lop": ["10A1"]}]
    for ai in ("h1", "a2", "s1"):
        kq, _ = _rpc(pg, ai, "public.danh_sach_chu_nhiem('%s')" % ORG1)
        assert not kq["ok"]
    kq, _ = _rpc(pg, "a2", "public.danh_sach_chu_nhiem('%s')" % ORG2)
    assert kq["ok"] and kq["data"] == []
