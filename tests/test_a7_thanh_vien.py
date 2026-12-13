# -*- coding: utf-8 -*-
"""A7: nhap danh sach hoc sinh (nhap_danh_sach), tham gia bang danh sach cho san hoac ma moi (tham_gia),
tu duyet theo ten mien email, danh sach cho duyet (danh_sach_cho_duyet) va duyet/tu choi.

Fixture W2: a1 admin O1, a2 admin O2, s1/s2 hoc sinh O1, o1 chua thuoc truong nao (email o1@t.test), c1 club_staff O1,
x1 admin dang cho duyet O1, z1 PA. Ma moi AAAAAAAAAA (hoc sinh, O1, 1 luot). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401

XAC_MINH = "update neon_auth.\"user\" set \"emailVerified\" = true;"


def _rpc(pg, actor, call, pre_su="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre_su, "select %s::text;" % call + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def _nhap(rows, xem=False, org=ORG1):
    return "public.nhap_danh_sach('%s', '%s'::jsonb, %s)" % (org, json.dumps(rows).replace("'", "''"), "true" if xem else "false")


DS = [
    {"email": "O1@T.Test", "full_name": "Hoc sinh moi", "class_name": "10A1", "student_code": "S100"},
    {"email": "new2@t.test", "full_name": "Ban hai", "class_name": "10A2", "student_code": "S101"},
]


# ------------------------------------------------------------------ nhap danh sach
def test_admin_xem_truoc_khong_ghi(pg):  # noqa: F811
    kq, du = _rpc(pg, "a1", _nhap(DS, xem=True), sau="reset role; select count(*) from public.roster_entry;")
    assert kq["ok"] and kq["data"]["them"] == 2 and kq["data"]["xem_truoc"] is True
    assert du == ["0"]


def test_admin_nhap_ghi_va_cap_nhat(pg):  # noqa: F811
    sau = ("reset role; select email || ':' || class_name from public.roster_entry order by email;"
           "select count(*) from public.audit_log where action = 'nhap_danh_sach';")
    kq, du = _rpc(pg, "a1", _nhap(DS), sau=sau)
    assert kq["ok"] and kq["data"]["them"] == 2 and kq["data"]["cap_nhat"] == 0
    assert du == ["new2@t.test:10A2", "o1@t.test:10A1", "1"]
    # nhap lai cung email: cap nhat, khong them
    sua = [dict(DS[0], class_name="11B")]
    kq2, du2 = _rpc(pg, "a1", _nhap(sua), pre_su="", sau="reset role; select class_name from public.roster_entry where email = 'o1@t.test';")
    assert kq2["ok"] and kq2["data"]["them"] == 1  # lan nay la giao dich moi (ROLLBACK lan truoc)


def test_nhap_lai_trong_cung_giao_dich_la_cap_nhat(pg):  # noqa: F811
    kq, du = _rpc(pg, "a1", _nhap(DS), sau="select %s::text; reset role; select class_name from public.roster_entry where email = 'o1@t.test';"
                  % _nhap([dict(DS[0], class_name="11B")]))
    assert kq["ok"]
    j2 = json.loads(du[0])
    assert j2["ok"] and j2["data"]["cap_nhat"] == 1 and j2["data"]["them"] == 0
    assert du[1] == "11B"


def test_loi_theo_dong_khong_ghi_gi(pg):  # noqa: F811
    rows = [
        {"email": "khong-phai-email", "full_name": "x"},
        {"email": "a@t.test", "student_code": "co dau cach"},
        {"email": "b@t.test", "student_code": "S200"},
        {"email": "B@t.test", "student_code": "S201"},
        {"email": "c@t.test", "student_code": "S200"},
        {"email": "d@t.test", "student_code": "S001"},   # ma cua s1 dang hoc
        {"email": "e@t.test", "class_name": "x" * 65},
    ]
    kq, du = _rpc(pg, "a1", _nhap(rows), sau="reset role; select count(*) from public.roster_entry;")
    assert kq["ok"] is False and kq["errors"][0]["code"] == "danh_sach_co_loi"
    ma = [(x["code"], x["params"]["dong"]) for x in kq["data"]["loi_dong"]]
    assert ma == [("email_sai", 1), ("ma_hoc_sinh_sai", 2), ("trung_email_trong_tep", 4),
                  ("trung_ma_trong_tep", 5), ("ma_da_dung", 6), ("lop_sai", 7)]
    assert du == ["0"]


def test_ma_cua_chinh_hoc_sinh_do_khong_bi_coi_la_trung(pg):  # noqa: F811
    kq, _ = _rpc(pg, "a1", _nhap([{"email": "s1@t.test", "student_code": "S001", "class_name": "12C"}]),
                 sau="reset role;")
    assert kq["ok"], kq


def test_hoan_doi_ma_hai_hoc_sinh(pg):  # noqa: F811
    rows = [{"email": "s1@t.test", "student_code": "S002"}, {"email": "s2@t.test", "student_code": "S001"}]
    kq, du = _rpc(pg, "a1", _nhap(rows), sau=(
        "reset role; select m.student_code from public.membership m where m.user_id in ('%s','%s') and m.role = 'student' "
        "order by m.user_id;" % (U["s1"], U["s2"])))
    assert kq["ok"], kq
    assert du == ["S002", "S001"]


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "o1", "p1"])
def test_khong_phai_admin_truong_khong_nhap_duoc(pg, actor):  # noqa: F811
    kq, _ = _rpc(pg, actor, _nhap(DS))
    assert kq["ok"] is False and kq["errors"][0]["code"] == "khong_du_quyen"


def test_pa_nhap_duoc(pg):  # noqa: F811
    kq, _ = _rpc(pg, "z1", _nhap(DS))
    assert kq["ok"]


def test_danh_sach_trong_va_qua_dai(pg):  # noqa: F811
    kq, _ = _rpc(pg, "a1", _nhap([]))
    assert kq["errors"][0]["code"] == "danh_sach_trong"
    kq, _ = _rpc(pg, "a1", _nhap([{"email": "x%d@t.test" % i} for i in range(5001)]))
    assert kq["errors"][0]["code"] == "danh_sach_qua_dai"


def test_roster_chi_admin_doc_va_khong_ai_ghi_thang(pg):  # noqa: F811
    nap = "insert into public.roster_entry (org_id, email) values ('%s', 'q@t.test');" % ORG1
    for actor, thay in (("a1", "1"), ("a2", "0"), ("s1", "0"), ("z1", "1")):
        rc, out, err = _as(pg, actor, nap, "select count(*) from public.roster_entry;")
        assert rc == 0 and out == thay, (actor, out, err)
    rc, _, err = _as(pg, "a1", "", "insert into public.roster_entry (org_id, email) values ('%s', 'w@t.test');" % ORG1)
    assert rc != 0 and "permission denied" in err
    rc, _, err = _as(pg, "a1", nap, "update public.roster_entry set class_name = 'x';")
    assert rc != 0 and "permission denied" in err
    rc, out, err = _as(pg, "a1", nap, "delete from public.roster_entry; select count(*) from public.roster_entry;")
    assert rc == 0 and out == "0", err


# ------------------------------------------------------------------ tham gia
NAP_DS = ("insert into public.roster_entry (org_id, email, full_name, class_name, student_code) values "
          "('%s', 'o1@t.test', 'Ten', '10A1', 'S100');" % ORG1)


def test_dang_nhap_lan_dau_vao_thang_neu_co_trong_danh_sach(pg):  # noqa: F811
    sau = ("reset role; select status || ':' || class_name || ':' || student_code from public.membership where user_id = '%s';"
           "select (claimed_by = '%s')::text from public.roster_entry where email = 'o1@t.test';" % (U["o1"], U["o1"]))
    kq, du = _rpc(pg, "o1", "public.tham_gia(null)", pre_su=XAC_MINH + NAP_DS, sau=sau)
    assert kq["ok"] and kq["data"]["vao"] == [{"org": "o1", "role": "student", "status": "active"}]
    assert du == ["active:10A1:S100", "true"]


def test_email_chua_xac_minh_khong_nhan_danh_sach(pg):  # noqa: F811
    kq, du = _rpc(pg, "o1", "public.tham_gia(null)", pre_su=NAP_DS,
                  sau="reset role; select count(*) from public.membership where user_id = '%s';" % U["o1"])
    assert kq["ok"] and kq["data"]["vao"] == [] and du == ["0"]


def test_khong_co_trong_danh_sach_thi_khong_vao_truong_nao(pg):  # noqa: F811
    kq, _ = _rpc(pg, "o1", "public.tham_gia('')", pre_su=XAC_MINH)
    assert kq["ok"] and kq["data"]["vao"] == []


def test_ma_moi_khong_ten_mien_thi_cho_duyet_va_tinh_luot(pg):  # noqa: F811
    sau = ("reset role; select status from public.membership where user_id = '%s' and org_id = '%s';"
           "select used from public.invite where code = 'AAAAAAAAAA';" % (U["o1"], ORG1))
    kq, du = _rpc(pg, "o1", "public.tham_gia(' aaaaaaaaaa ')", pre_su=XAC_MINH, sau=sau)
    assert kq["ok"] and kq["data"]["vao"][0]["status"] == "pending"
    assert du == ["pending", "1"]


def test_ma_moi_cung_ten_mien_truong_thi_vao_thang(pg):  # noqa: F811
    pre = XAC_MINH + "update public.organization set email_domain = 't.test' where id = '%s';" % ORG1
    kq, _ = _rpc(pg, "o1", "public.tham_gia('AAAAAAAAAA')", pre_su=pre)
    assert kq["data"]["vao"][0]["status"] == "active"


def test_ten_mien_khong_tinh_khi_email_chua_xac_minh(pg):  # noqa: F811
    pre = "update public.organization set email_domain = 't.test' where id = '%s';" % ORG1
    kq, _ = _rpc(pg, "o1", "public.tham_gia('AAAAAAAAAA')", pre_su=pre)
    assert kq["data"]["vao"][0]["status"] == "pending"


def test_ma_moi_kem_danh_sach_thi_vao_thang_voi_lop(pg):  # noqa: F811
    kq, du = _rpc(pg, "o1", "public.tham_gia('AAAAAAAAAA')", pre_su=XAC_MINH + NAP_DS,
                  sau="reset role; select class_name from public.membership where user_id = '%s';" % U["o1"])
    assert kq["data"]["vao"][0]["status"] == "active" and du == ["10A1"]


def test_ma_moi_phu_huynh_luon_cho_duyet_ke_ca_cung_ten_mien(pg):  # noqa: F811
    pre = XAC_MINH + ("update public.organization set email_domain = 't.test' where id = '%s';"
                      "insert into public.invite (org_id, role, code) values ('%s', 'parent', 'PPPPPPPPPP');" % (ORG1, ORG1))
    kq, _ = _rpc(pg, "o1", "public.tham_gia('PPPPPPPPPP')", pre_su=pre)
    assert kq["data"]["vao"][0] == {"org": "o1", "role": "parent", "status": "pending"}


@pytest.mark.parametrize("vai", ["club_staff", "homeroom"])
def test_ma_moi_giao_vien_luon_cho_duyet_ke_ca_cung_ten_mien(pg, vai):  # noqa: F811
    """Lo ma giao vien: hoc sinh co email truong da xac minh cung chi cho duyet, khong thanh giao vien ngay."""
    pre = XAC_MINH + ("update public.organization set email_domain = 't.test' where id = '%s';"
                      "insert into public.invite (org_id, role, code) values ('%s', '%s', 'GGGGGGGGGG');" % (ORG1, ORG1, vai))
    sau = ("reset role; select status from public.membership where user_id = '%s' and org_id = '%s' and role = '%s';"
           % (U["o1"], ORG1, vai))
    kq, du = _rpc(pg, "o1", "public.tham_gia('GGGGGGGGGG')", pre_su=pre, sau=sau)
    assert kq["data"]["vao"][0] == {"org": "o1", "role": vai, "status": "pending"}
    assert du == ["pending"]


@pytest.mark.parametrize("ma,pre,code", [
    ("ZZZZZZZZZZ", "", "ma_moi_sai"),
    ("ngan", "", "ma_moi_sai"),
    ("AAAAAAAAAA", "update public.invite set expires_at = now() - interval '1 hour' where code = 'AAAAAAAAAA';", "ma_moi_het_han"),
    ("AAAAAAAAAA", "update public.invite set used = 1 where code = 'AAAAAAAAAA';", "ma_moi_het_luot"),
    ("AAAAAAAAAA", "update public.organization set status = 'suspended' where id = '%s';" % ORG1, "truong_chua_hoat_dong"),
])
def test_ma_moi_loi(pg, ma, pre, code):  # noqa: F811
    kq, du = _rpc(pg, "o1", "public.tham_gia('%s')" % ma, pre_su=pre,
                  sau="reset role; select count(*) from public.membership where user_id = '%s';" % U["o1"])
    assert kq["ok"] is False and kq["errors"][0]["code"] == code and du == ["0"]


def test_da_la_thanh_vien_khong_ton_luot(pg):  # noqa: F811
    kq, du = _rpc(pg, "s1", "public.tham_gia('AAAAAAAAAA')",
                  sau="reset role; select used from public.invite where code = 'AAAAAAAAAA';")
    assert kq["ok"] and kq["data"]["vao"][0]["status"] == "active" and du == ["0"]


def test_da_roi_truong_dung_ma_moi_thi_cho_duyet_lai(pg):  # noqa: F811
    pre = "update public.membership set status = 'left' where user_id = '%s';" % U["s2"]
    kq, _ = _rpc(pg, "s2", "public.tham_gia('AAAAAAAAAA')", pre_su=pre)
    assert kq["data"]["vao"][0]["status"] == "pending"


def test_chua_dang_nhap(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; set local role authenticated; select public.tham_gia('AAAAAAAAAA')::text; rollback;")
    assert rc == 0, err
    assert json.loads(out)["errors"][0]["code"] == "khong_dang_nhap"


def test_ma_hoc_sinh_da_bi_chiem_van_vao_nhung_bo_ma(pg):  # noqa: F811
    # S001 dang thuoc s1; dong danh sach cua o1 cung S001 (nhap tu truoc khi s1 doi ma) -> o1 vao, khong mang ma.
    pre = XAC_MINH + ("insert into public.roster_entry (org_id, email, class_name, student_code) values "
                      "('%s', 'o1@t.test', '10A1', 'S001');" % ORG1)
    kq, du = _rpc(pg, "o1", "public.tham_gia(null)", pre_su=pre,
                  sau="reset role; select coalesce(student_code, '-') || ':' || class_name from public.membership where user_id = '%s';" % U["o1"])
    assert kq["data"]["vao"][0]["status"] == "active" and du == ["-:10A1"]


# ------------------------------------------------------------------ ten mien
@pytest.mark.parametrize("ten,ok", [("thpt-abc.edu.vn", True), ("gmail.com", False), ("Khong Hop Le", False), ("a", False)])
def test_ten_mien_truong(pg, ten, ok):  # noqa: F811
    # F2/S4: tu nay chi platform admin (z1) dat duoc ten mien; admin truong bi chan (xem test_sua_f2_dinh_danh.py).
    rc, _, err = _as(pg, "z1", "", "update public.organization set email_domain = '%s' where id = '%s';" % (ten, ORG1))
    assert (rc == 0) is ok, err


def test_hoc_sinh_khong_dat_ten_mien(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", "update public.organization set email_domain = 'x.edu.vn' where id = '%s' returning 1;" % ORG1)
    assert rc == 0 and out == "", err


# ------------------------------------------------------------------ cho duyet
def test_danh_sach_cho_duyet_va_duyet(pg):  # noqa: F811
    kq, du = _rpc(pg, "a1", "public.danh_sach_cho_duyet('%s')" % ORG1)
    assert kq["ok"] and [(x["role"], x["email"]) for x in kq["data"]] == [("school_admin", "x1@t.test")]
    rc, out, err = _as(pg, "a1", "", "update public.membership set status = 'active' where user_id = '%s' returning status;" % U["x1"])
    assert rc == 0 and out == "active", err


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "o1"])
def test_khong_phai_admin_khong_xem_cho_duyet(pg, actor):  # noqa: F811
    kq, _ = _rpc(pg, actor, "public.danh_sach_cho_duyet('%s')" % ORG1)
    assert kq["ok"] is False and kq["errors"][0]["code"] == "khong_du_quyen"


def test_ham_noi_bo_khong_goi_duoc(pg):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", "select public._a7_dat_thanh_vien('%s', '%s', 'school_admin', 'active', null, null, true);" % (ORG2, U["a1"]))
    assert rc != 0 and "permission denied" in err
