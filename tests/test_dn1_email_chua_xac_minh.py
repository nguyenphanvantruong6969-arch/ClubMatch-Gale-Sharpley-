# -*- coding: utf-8 -*-
"""DN1: tai khoan dang nhap bang Microsoft ma email CHUA xac minh (khach trong tenant, tai khoan ca nhan, thieu claim
xms_edov) khong duoc nhan vai hay dong danh sach nao theo email, du email trung het. Chu tenant nao cung tu dat duoc
email cho tai khoan cua minh, nen chi neon_auth."user"."emailVerified" moi la bang chung.

Fixture W2: o1 co tai khoan, chua thuoc truong nao (o1@t.test). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json
import pathlib

from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401

# Tai khoan do Neon Auth tao cho Microsoft khong co claim: emailVerified = false, providerId = 'microsoft'.
MS = ("update neon_auth.\"user\" set \"emailVerified\" = false where id = '%(u)s';"
      "insert into neon_auth.account (id, \"accountId\", \"providerId\", \"userId\", \"createdAt\", \"updatedAt\")"
      " values (gen_random_uuid(), 'oid-la', 'microsoft', '%(u)s', now(), now());") % {"u": U["o1"]}
XAC_MINH = "update neon_auth.\"user\" set \"emailVerified\" = true where id = '%s';" % U["o1"]
# Email trung: dong hoc sinh o truong 1, dong giao vien o truong 2; ten mien truong cung trung.
TRUNG = ("insert into public.roster_entry (org_id, email, full_name, class_name, student_code, vai_tro) values "
         "('%s', 'o1@t.test', 'Hoc sinh', '10A1', 'S900', 'student'),"
         "('%s', 'o1@t.test', 'Giao vien', null, null, 'teacher');"
         "update public.organization set email_domain = 't.test' where id = '%s';") % (ORG1, ORG2, ORG1)
DOC = ("select (select count(*) from public.organization) || ' ' || (select count(*) from public.membership)"
       " || ' ' || (select count(*) from public.roster_entry) || ' ' || (select count(*) from public.notification)"
       " || ' ' || (select count(*) from public.invite) || ' ' || public.is_platform_admin()::text;")
SAU = ("reset role; select count(*) from public.membership where user_id = '%(u)s';"
       "select count(*) from public.roster_entry where claimed_by = '%(u)s';") % {"u": U["o1"]}


def _chay(pg, pre, body):  # noqa: F811
    rc, out, err = _as(pg, "o1", pre, body)
    assert rc == 0, err
    return out.splitlines()


def test_khong_nhan_danh_sach_va_khong_doc_duoc_gi(pg):  # noqa: F811
    dong = _chay(pg, TRUNG + MS, "select public.tham_gia(null)::text;" + DOC + SAU)
    assert json.loads(dong[0])["data"]["vao"] == []
    assert dong[1] == "0 0 0 0 0 false"
    assert dong[2:] == ["0", "0"]


def test_ma_moi_cung_chi_cho_duyet_khong_nhan_dong_danh_sach(pg):  # noqa: F811
    dong = _chay(pg, TRUNG + MS, "select public.tham_gia('AAAAAAAAAA')::text;"
                 "select count(*) from public.roster_entry;" + SAU)
    assert [v["status"] for v in json.loads(dong[0])["data"]["vao"]] == ["pending"]
    assert dong[1:] == ["0", "1", "0"]  # khong doc danh sach; mot membership dang cho; khong nhan dong nao


def test_khong_dang_ky_duoc_truong(pg):  # noqa: F811
    dong = _chay(pg, MS, "select public.dang_ky_truong('THPT La', 'thpt-la', 'Ha Noi', 'Hieu pho', 900, '')::text;")
    assert json.loads(dong[0])["ok"] is False


def test_doi_chung_email_da_xac_minh_thi_vao_thang(pg):  # noqa: F811
    """Cung du lieu, chi khac emailVerified: chung to ba test tren khong rong."""
    dong = _chay(pg, TRUNG + MS + XAC_MINH, "select public.tham_gia(null)::text;" + SAU)
    assert [v["status"] for v in json.loads(dong[0])["data"]["vao"]] == ["active"]
    assert dong[1:] == ["1", "1"]


def test_ma_nguon_web_khong_tu_dat_email_da_xac_minh():
    """Ma web khong bao gio tu dat emailVerified hay tu gan tai khoan theo email."""
    goc = pathlib.Path(__file__).resolve().parent.parent / "web" / "src"
    for tep in goc.rglob("*.ts*"):
        chu = tep.read_text(encoding="utf-8")
        assert "emailVerified" not in chu and "allowDifferentEmails" not in chu, tep
