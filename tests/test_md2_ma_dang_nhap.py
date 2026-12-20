# -*- coding: utf-8 -*-
"""MD2: bang ma_dang_nhap (chi luu HMAC + 4 ky tu cuoi) va roster_entry khong bat buoc email, co vai_tro.

Fixture W2: a1 admin O1, a2 admin O2, s1/s2 hoc sinh O1, c1 club_staff O1 (giao vien), x1 admin dang cho duyet O1,
o1 chua thuoc truong nao, z1 PA. Moi lan thu nam trong BEGIN ... ROLLBACK.

Ma tran RLS: chi school_admin DANG HOAT DONG cua dung truong doc duoc ma_dang_nhap (khong co cot ma_bam); hoc sinh,
giao vien, admin truong khac, admin cho duyet, PA va an danh khong doc; khong vai nguoi dung nao ghi thang; service_role ghi.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401

R1 = "00000000-0000-0000-0000-0000000e0001"   # roster O1
R2 = "00000000-0000-0000-0000-0000000e0002"   # roster O2
R3 = "00000000-0000-0000-0000-0000000e0003"   # roster O1, chua co ma
R4 = "00000000-0000-0000-0000-0000000e0004"   # roster O2, chua co ma
M1 = "00000000-0000-0000-0000-0000000e00a1"   # ma cua R1
M2 = "00000000-0000-0000-0000-0000000e00a2"   # ma cua R2
BAM1 = "\\x" + "11" * 32
BAM2 = "\\x" + "22" * 32
COT = "id, org_id, roster_id, user_id, goi_y, phien_ban_pepper, trang_thai, tao_luc, thu_hoi_luc, dung_lan_cuoi"

NAP = """
insert into public.roster_entry (id, org_id, email, full_name, class_name, student_code) values
  ('%(R1)s', '%(O1)s', null, 'Hoc sinh khong email', '10A1', 'HS900'),
  ('%(R2)s', '%(O2)s', null, 'Hoc sinh O2', '10B1', 'HS901'),
  ('%(R3)s', '%(O1)s', null, 'Chua co ma', '10A1', 'HS902'),
  ('%(R4)s', '%(O2)s', null, 'Chua co ma O2', '10B1', 'HS903');
insert into public.ma_dang_nhap (id, org_id, roster_id, ma_bam, goi_y) values
  ('%(M1)s', '%(O1)s', '%(R1)s', '%(B1)s', 'WF2C'),
  ('%(M2)s', '%(O2)s', '%(R2)s', '%(B2)s', 'AB12');
""" % dict(R1=R1, R2=R2, R3=R3, R4=R4, M1=M1, M2=M2, O1=ORG1, O2=ORG2, B1=BAM1, B2=BAM2)


def _rpc(pg, actor, call, pre_su="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre_su, "select %s::text;" % call + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def _nhap(rows, xem=False, khong_email=None, org=ORG1):
    them = "" if khong_email is None else ", %s" % ("true" if khong_email else "false")
    return "public.nhap_danh_sach('%s', '%s'::jsonb, %s%s)" % (
        org, json.dumps(rows).replace("'", "''"), "true" if xem else "false", them)


# ------------------------------------------------------------------ ma tran doc
@pytest.mark.parametrize("actor,thay", [
    ("a1", "WF2C"),   # admin O1: chi ma cua truong minh
    ("a2", "AB12"),   # admin O2
    ("s1", ""),       # hoc sinh
    ("c1", ""),       # giao vien (club_staff)
    ("x1", ""),       # admin dang cho duyet
    ("o1", ""),       # khong thuoc truong nao
    ("z1", ""),       # PA: khong doc (LT4 se co mo khoa khan rieng)
])
def test_ma_tran_doc(pg, actor, thay):  # noqa: F811
    rc, out, err = _as(pg, actor, NAP, "select coalesce(string_agg(goi_y, ',' order by goi_y), '') from public.ma_dang_nhap;")
    assert rc == 0, err
    assert out == thay


def test_khong_ai_doc_duoc_ma_bam(pg):  # noqa: F811
    for actor in ("a1", "z1", "s1"):
        rc, _, err = _as(pg, actor, NAP, "select ma_bam from public.ma_dang_nhap;")
        assert rc != 0 and "permission denied" in err, (actor, err)
        rc, _, err = _as(pg, actor, NAP, "select * from public.ma_dang_nhap;")
        assert rc != 0 and "permission denied" in err, (actor, err)
    # liet ke dung cot thi doc duoc
    rc, out, err = _as(pg, "a1", NAP, "select count(*) from (select %s from public.ma_dang_nhap) x;" % COT)
    assert rc == 0 and out == "1", err


def test_an_danh_khong_doc(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; %s set local role anonymous; select goi_y from public.ma_dang_nhap; rollback;" % NAP)
    assert rc != 0 and "permission denied" in err


@pytest.mark.parametrize("actor", ["a1", "z1", "s1", "c1"])
def test_nguoi_dung_khong_ghi_thang(pg, actor):  # noqa: F811
    ins = ("insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', 'ZZZZ');"
           % (ORG1, R1, "33" * 32))
    for cau in (ins, "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now();",
                "delete from public.ma_dang_nhap;"):
        rc, _, err = _as(pg, actor, NAP, cau)
        assert rc != 0 and "permission denied" in err, (actor, cau, err)


# ------------------------------------------------------------------ rang buoc (service_role / chu so huu)
def _sv(pg, body):  # noqa: F811
    return pg.psql("begin; %s set local role service_role; %s rollback;" % (NAP, body))


def test_service_role_ghi_duoc_va_thu_hoi(pg):  # noqa: F811
    rc, out, err = _sv(pg, "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
                           "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', 'K7QM');"
                           "select count(*) from public.ma_dang_nhap where roster_id = '%s';" % (M1, ORG1, R1, "44" * 32, R1))
    assert rc == 0, err
    assert out.endswith("2")


def test_mot_ma_hieu_luc_moi_dong_roster(pg):  # noqa: F811
    rc, _, err = _sv(pg, "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', 'K7QM');"
                         % (ORG1, R1, "44" * 32))
    assert rc != 0 and "ma_dang_nhap_mot_hieu_luc_uq" in err


def test_ma_bam_duy_nhat_va_dung_32_byte(pg):  # noqa: F811
    rc, _, err = _sv(pg, "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
                         "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '%s', 'K7QM');"
                         % (M1, ORG1, R1, BAM2))
    assert rc != 0 and "duplicate key" in err
    rc, _, err = _sv(pg, "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x1234', 'K7QM');"
                         % (ORG1, R1))
    assert rc != 0 and "check" in err


def test_ma_khong_tro_sang_roster_truong_khac(pg):  # noqa: F811
    rc, _, err = _sv(pg, "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', 'K7QM');"
                         % (ORG1, R4, "55" * 32))
    assert rc != 0 and "ma_dang_nhap_roster_fk" in err


@pytest.mark.parametrize("goi_y", ["WF2", "wf2c", "WF2CX", "WFIC", "WFOC"])
def test_goi_y_dung_dang(pg, goi_y):  # noqa: F811
    rc, _, err = _sv(pg, "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', '%s');"
                         % (ORG1, R3, "66" * 32, goi_y))
    assert rc != 0 and "goi_y_check" in err, (goi_y, err)


def test_goi_y_hop_le_ghi_duoc(pg):  # noqa: F811
    rc, _, err = _sv(pg, "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', '\\x%s', 'Z9A0');"
                         % (ORG1, R3, "66" * 32))
    assert rc == 0, err


@pytest.mark.parametrize("cau", [
    "update public.ma_dang_nhap set ma_bam = '\\x%s' where id = '%s';" % ("77" * 32, M1),
    "update public.ma_dang_nhap set goi_y = 'ZZZZ' where id = '%s';" % M1,
    "update public.ma_dang_nhap set org_id = '%s', roster_id = '%s' where id = '%s';" % (ORG2, R2, M1),
    "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi' where id = '%s';" % M1,          # thieu thu_hoi_luc
])
def test_cot_bat_bien(pg, cau):  # noqa: F811
    rc, _, err = _sv(pg, cau)
    assert rc != 0, cau


def test_da_thu_hoi_khong_song_lai(pg):  # noqa: F811
    rc, _, err = _sv(pg, "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
                         "update public.ma_dang_nhap set trang_thai = 'hieu_luc', thu_hoi_luc = null where id = '%s';" % (M1, M1))
    assert rc != 0 and "khong dung lai" in err


def test_nhat_ky_khong_co_ma_bam(pg):  # noqa: F811
    rc, out, err = _sv(pg, "update public.ma_dang_nhap set dung_lan_cuoi = now() where id = '%s';"
                           "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
                           "reset role;"
                           "select action || ':' || (after ? 'ma_bam')::text || ':' || coalesce((before ? 'ma_bam')::text, '-') "
                           "from public.audit_log where entity = 'ma_dang_nhap' and entity_id = '%s' order by id;" % (M1, M1, M1))
    assert rc == 0, err
    # insert (NAP) + update thu hoi; cap nhat dung_lan_cuoi khong ghi nhat ky
    assert out.splitlines()[-2:] == ["insert:false:-", "update:false:false"]


def test_xoa_roster_xoa_ma(pg):  # noqa: F811
    rc, out, err = _sv(pg, "delete from public.roster_entry where id = '%s'; select count(*) from public.ma_dang_nhap;" % R1)
    assert rc == 0, err
    assert out.endswith("1")


def test_chi_doc_chan_ghi_tu_nguoi_dung(pg):  # noqa: F811
    rc, out, err = pg.psql("select count(*) from pg_trigger where tgname = 'a0_chi_doc' "
                           "and tgrelid = 'public.ma_dang_nhap'::regclass;")
    assert rc == 0 and out == "1", err


# ------------------------------------------------------------------ roster_entry: email tuy chon, vai_tro
def test_roster_vai_tro_mac_dinh_va_rang_buoc(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; insert into public.roster_entry (org_id, email) values ('%s', 'q@t.test') returning vai_tro; rollback;" % ORG1)
    assert rc == 0 and out == "student", err
    rc, _, err = pg.psql("begin; insert into public.roster_entry (org_id, email, vai_tro) values ('%s', 'q@t.test', 'admin'); rollback;" % ORG1)
    assert rc != 0 and "roster_entry_vai_tro_check" in err
    rc, _, err = pg.psql("begin; insert into public.roster_entry (org_id, email, student_code) values ('%s', null, null); rollback;" % ORG1)
    assert rc != 0 and "roster_entry_co_khoa_check" in err


def test_mac_dinh_van_bat_email(pg):  # noqa: F811
    """Luat 1: khong truyen p_khong_email -> dong thieu email van loi email_sai nhu truoc."""
    for kq_call in (_nhap([{"full_name": "x", "student_code": "S500"}]),
                    _nhap([{"full_name": "x", "student_code": "S500"}], khong_email=False)):
        kq, _ = _rpc(pg, "a1", kq_call)
        assert kq["ok"] is False
        assert [(x["code"], x["params"]["dong"]) for x in kq["data"]["loi_dong"]] == [("email_sai", 1)]


DS_KHONG_EMAIL = [
    {"full_name": "Hoc sinh mot", "class_name": "10A1", "student_code": "HS100"},
    {"full_name": "Co giao", "student_code": "GV01", "vai_tro": "teacher"},
    {"email": "co@t.test", "full_name": "Co email", "class_name": "10A2", "student_code": "HS101"},
]


def test_nhap_khong_email(pg):  # noqa: F811
    sau = ("reset role; select coalesce(email, '-') || ':' || student_code || ':' || vai_tro || ':' || coalesce(class_name, '-') "
           "from public.roster_entry order by student_code;")
    kq, du = _rpc(pg, "a1", _nhap(DS_KHONG_EMAIL, khong_email=True), sau=sau)
    assert kq["ok"], kq
    assert kq["data"]["them"] == 3 and kq["data"]["cap_nhat"] == 0
    assert du == ["-:GV01:teacher:-", "-:HS100:student:10A1", "co@t.test:HS101:student:10A2"]


def test_nhap_lai_khong_email_la_cap_nhat_theo_ma(pg):  # noqa: F811
    lan2 = [{"full_name": "Hoc sinh mot (moi)", "class_name": "11A1", "student_code": "HS100"}]
    kq, du = _rpc(pg, "a1", _nhap(DS_KHONG_EMAIL, khong_email=True),
                  sau="select %s::text; reset role; select full_name || ':' || class_name from public.roster_entry "
                      "where student_code = 'HS100'; select count(*) from public.roster_entry;" % _nhap(lan2, khong_email=True))
    assert kq["ok"]
    j2 = json.loads(du[0])
    assert j2["ok"] and j2["data"] == {"them": 0, "cap_nhat": 1, "loi_dong": [], "xem_truoc": False}
    assert du[1:] == ["Hoc sinh mot (moi):11A1", "3"]


def test_khong_email_giu_email_cu_khi_trung_ma(pg):  # noqa: F811
    """Dong co email da nhap truoc; lan sau nhap khong email cung ma -> cap nhat dong do, giu email."""
    kq, du = _rpc(pg, "a1", _nhap([{"email": "co@t.test", "student_code": "HS300", "full_name": "A"}]),
                  sau="select %s::text; reset role; select email || ':' || full_name from public.roster_entry;"
                      % _nhap([{"student_code": "HS300", "full_name": "B"}], khong_email=True))
    assert kq["ok"] and json.loads(du[0])["ok"]
    assert du[1:] == ["co@t.test:B"]


def test_loi_dong_khong_email(pg):  # noqa: F811
    rows = [
        {"full_name": "khong ma"},                                   # thieu ca email lan ma
        {"student_code": "co dau cach"},                             # ma sai -> khong co khoa
        {"student_code": "HS1", "vai_tro": "admin"},                 # vai sai
        {"student_code": "HS2"},
        {"student_code": "HS2"},                                     # trung ma trong tep
        {"student_code": "S001"},                                    # ma cua s1 dang hoc
        {"email": "e@t.test", "student_code": "HS1"},                # email row dung ma cua dong khong email trong tep
    ]
    kq, du = _rpc(pg, "a1", _nhap(rows, khong_email=True), sau="reset role; select count(*) from public.roster_entry;")
    assert kq["ok"] is False
    ma = [(x["code"], x["params"]["dong"]) for x in kq["data"]["loi_dong"]]
    assert ma == [("thieu_email_va_ma", 1), ("ma_hoc_sinh_sai", 2), ("vai_tro_sai", 3),
                  ("trung_ma_trong_tep", 5), ("ma_da_dung", 6), ("trung_ma_trong_tep", 7)]
    assert du == ["0"]


def test_dong_email_khong_lay_ma_cua_dong_khong_email_da_co(pg):  # noqa: F811
    pre = "insert into public.roster_entry (org_id, email, student_code) values ('%s', null, 'HS777');" % ORG1
    kq, _ = _rpc(pg, "a1", _nhap([{"email": "moi@t.test", "student_code": "HS777"}]), pre_su=pre)
    assert kq["ok"] is False and kq["data"]["loi_dong"][0]["code"] == "ma_da_dung"


def test_dong_khong_email_da_nhan_cap_nhat_lop_membership(pg):  # noqa: F811
    """Dong khong email da duoc nguoi dung bong nhan (claimed_by): nhap lai doi lop -> lop membership doi theo; ma cua
    chinh nguoi do khong bi coi la trung."""
    pre = ("insert into public.roster_entry (org_id, email, student_code, class_name, claimed_by) "
           "values ('%s', null, 'S001', '10A1', '%s');" % (ORG1, U["s1"]))
    kq, du = _rpc(pg, "a1", _nhap([{"student_code": "S001", "class_name": "12C"}], khong_email=True), pre_su=pre,
                  sau="reset role; select class_name from public.membership where user_id = '%s' and role = 'student';" % U["s1"])
    assert kq["ok"], kq
    assert du == ["12C"]


def test_dong_giao_vien_khong_doi_membership_hoc_sinh(pg):  # noqa: F811
    kq, du = _rpc(pg, "a1", _nhap([{"email": "s1@t.test", "student_code": "S001", "class_name": "GV", "vai_tro": "teacher"}]),
                  sau="reset role; select coalesce(class_name, '-') || ':' || student_code from public.membership "
                      "where user_id = '%s' and role = 'student';" % U["s1"])
    assert kq["ok"], kq
    assert du == ["-:S001"]


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "o1"])
def test_khong_email_van_chi_admin_truong(pg, actor):  # noqa: F811
    kq, _ = _rpc(pg, actor, _nhap(DS_KHONG_EMAIL, khong_email=True))
    assert kq["ok"] is False and kq["errors"][0]["code"] == "khong_du_quyen"


def test_ham_cu_3_tham_so_da_bo(pg):  # noqa: F811
    rc, out, err = pg.psql("select count(*) from pg_proc where proname = 'nhap_danh_sach';")
    assert rc == 0 and out == "1", err


# ------------------------------------------------------------------ cac ca tu checker
def test_nhap_lai_khong_co_cot_vai_giu_giao_vien(pg):  # noqa: F811
    """Nguoi goi cu (khong gui vai_tro) nhap lai: giao vien da luu khong bi doi thanh hoc sinh."""
    kq, du = _rpc(pg, "a1", _nhap([{"email": "gv@t.test", "full_name": "Co", "vai_tro": "teacher"}]),
                  sau="select %s::text; reset role; select vai_tro from public.roster_entry where email = 'gv@t.test';"
                      % _nhap([{"email": "gv@t.test", "full_name": "Co (moi)"}]))
    assert kq["ok"] and json.loads(du[0])["ok"]
    assert du[1:] == ["teacher"]


def test_giao_vien_trong_tep_khong_nha_ma_membership(pg):  # noqa: F811
    """s1 la giao vien trong tep (khong nha ma S001 cua membership hoc sinh) -> dong khac lay S001 bi bao ma_da_dung,
    khong vo unique_violation tho."""
    rows = [{"email": "s1@t.test", "vai_tro": "teacher", "student_code": "GV9"},
            {"email": "moi@t.test", "student_code": "S001"}]
    kq, _ = _rpc(pg, "a1", _nhap(rows))
    assert kq["ok"] is False
    assert [(x["code"], x["params"]["dong"]) for x in kq["data"]["loi_dong"]] == [("ma_da_dung", 2)]


def test_a7_hoan_doi_ma_van_chay_voi_false_tuong_minh(pg):  # noqa: F811
    rows = [{"email": "s1@t.test", "student_code": "S002"}, {"email": "s2@t.test", "student_code": "S001"}]
    kq, du = _rpc(pg, "a1", _nhap(rows, khong_email=False), sau=(
        "reset role; select m.student_code from public.membership m where m.user_id in ('%s','%s') and m.role = 'student' "
        "order by m.user_id;" % (U["s1"], U["s2"])))
    assert kq["ok"], kq
    assert du == ["S002", "S001"]


def test_a7_ma_da_dung_voi_false_tuong_minh(pg):  # noqa: F811
    kq, _ = _rpc(pg, "a1", _nhap([{"email": "d@t.test", "student_code": "S001"}], khong_email=False))
    assert kq["ok"] is False and kq["data"]["loi_dong"][0]["code"] == "ma_da_dung"


def test_dong_khong_email_lay_ma_dong_email_vua_nha_la_them(pg):  # noqa: F811
    """Dong co email doi ma HS10 -> HS11; dong khong email lay HS10: dem la 'them' va ghi ra mot dong moi (khong trung nguoi)."""
    pre = "insert into public.roster_entry (org_id, email, student_code) values ('%s', 'a@t.test', 'HS10');" % ORG1
    rows = [{"email": "a@t.test", "student_code": "HS11"}, {"student_code": "HS10", "full_name": "Ban moi"}]
    kq, du = _rpc(pg, "a1", _nhap(rows, xem=True, khong_email=True), pre_su=pre)
    assert kq["ok"] and kq["data"]["them"] == 1 and kq["data"]["cap_nhat"] == 1
    kq, du = _rpc(pg, "a1", _nhap(rows, khong_email=True), pre_su=pre,
                  sau="reset role; select coalesce(email, '-') || ':' || student_code from public.roster_entry "
                      "order by email nulls first, student_code collate \"C\";")
    assert kq["ok"], kq
    assert du == ["-:HS10", "a@t.test:HS11"]


def test_tham_gia_khong_nhan_dong_giao_vien(pg):  # noqa: F811
    pre = ("update neon_auth.\"user\" set \"emailVerified\" = true;"
           "insert into public.roster_entry (org_id, email, student_code, vai_tro) values ('%s', 'o1@t.test', 'GV1', 'teacher');"
           % ORG1)
    kq, du = _rpc(pg, "o1", "public.tham_gia(null)", pre_su=pre,
                  sau="reset role; select count(*) from public.membership where user_id = '%s';" % U["o1"])
    assert kq["ok"] and kq["data"]["vao"] == []
    assert du == ["0"]


def test_tham_gia_van_nhan_dong_hoc_sinh(pg):  # noqa: F811
    pre = ("update neon_auth.\"user\" set \"emailVerified\" = true;"
           "insert into public.roster_entry (org_id, email, student_code) values ('%s', 'o1@t.test', 'HS55');" % ORG1)
    kq, _ = _rpc(pg, "o1", "public.tham_gia(null)", pre_su=pre)
    assert kq["ok"] and kq["data"]["vao"][0]["status"] == "active"


def test_nhat_ky_xoa_khong_co_ma_bam(pg):  # noqa: F811
    rc, out, err = _sv(pg, "delete from public.roster_entry where id = '%s'; reset role;"
                           "select (before ? 'ma_bam')::text from public.audit_log where entity = 'ma_dang_nhap' "
                           "and action = 'delete';" % R1)
    assert rc == 0, err
    assert out.splitlines()[-1] == "false"


@pytest.mark.parametrize("cau", [
    # user_id dat mot lan
    "update public.ma_dang_nhap set user_id = '%s' where id = '%s'; update public.ma_dang_nhap set user_id = '%s' where id = '%s';"
    % (U["s1"], M1, U["s2"], M1),
    # thu_hoi_luc chi dat mot lan
    "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() - interval '1 day' where id = '%s';"
    "update public.ma_dang_nhap set thu_hoi_luc = now() where id = '%s';" % (M1, M1),
    # da thu hoi thi dong bang
    "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
    "update public.ma_dang_nhap set dung_lan_cuoi = now() where id = '%s';" % (M1, M1),
])
def test_guard_them(pg, cau):  # noqa: F811
    rc, _, err = _sv(pg, cau)
    assert rc != 0 and "ma_dang_nhap:" in err, err


def test_xoa_nguoi_dung_dua_user_id_ve_null(pg):  # noqa: F811
    rc, out, err = _sv(pg, "update public.ma_dang_nhap set user_id = '%s' where id = '%s';"
                           "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where id = '%s';"
                           "reset role; delete from neon_auth.\"user\" where id = '%s';"
                           "select coalesce(user_id::text, '-') from public.ma_dang_nhap where id = '%s';"
                           % (U["n1"], M1, M1, U["n1"], M1))
    assert rc == 0, err
    assert out.splitlines()[-1] == "-"
