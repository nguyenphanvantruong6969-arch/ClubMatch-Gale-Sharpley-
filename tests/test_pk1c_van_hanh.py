# -*- coding: utf-8 -*-
"""PK1 lô 3: mã đăng ký, đặt lại cho đồng nghiệp, bật theo hai mức, thông báo và thư. Dữ liệu MÔ PHỎNG, mọi lần thử bị huỷ.

Fixture W2: a1 quản trị O1, c1 giáo viên CLB O1, s1 học sinh O1, a2 quản trị O2, z1 quản trị nền tảng.
"""
import hashlib
from pathlib import Path

import pytest

from test_pk1b_chan import BAT, PHIEN, _chay, _ma, _nhu, _sv, _them, _uid
from test_w2_rls import ORG1, ORG2, U, pg  # noqa: F401

PH2 = "ab" * 32
MA = hashlib.sha256(b"ma-dang-ky").hexdigest()
ADMIN = _them("a1", "a" * 20) + _them("a1", "b" * 20)


def _cap(nguoi, boi="a1", org=ORG1, dat_lai="false", phien=PHIEN, bam=MA):
    return "select app.pk_cap_ma('%s','%s','%s','%s','%s',%s)::text;" % (U[boi], phien, org, U[nguoi], bam, dat_lai)


def _nhap(user, bam=MA, phien=PH2):
    return "select app.pk_dung_ma_dang_ky('%s','%s','%s')::text;" % (U[user], phien, bam)


def _bat(pham_vi, bat="true", user="a1"):
    return "select app.pk_bat_truong('%s','%s','%s',%s,'%s')::text;" % (U[user], PHIEN, ORG1, bat, pham_vi)


def _lay(pg, *lenh, hoi, truoc=""):  # noqa: F811
    """Chạy các lời gọi bằng vai máy chủ, rồi hỏi một câu; trả câu trả lời cuối."""
    out = _chay(pg, truoc, "set local role service_role;", " ".join(lenh) + " reset role; " + hoi)
    return out.splitlines()[-1]


def _cb(user, org, role="homeroom"):
    return "insert into public.membership (org_id, user_id, role, status) values ('%s','%s','%s','active'); " % (org, U[user], role)


def test_ma_dang_ky_mo_duong_them_khoa_dau_dung_mot_lan(pg):  # noqa: F811
    r = _sv(pg, ADMIN, _cap("c1"), _them("c1", "c" * 20, PH2), _nhap("c1"), _them("c1", "c" * 20, PHIEN),
            _them("c1", "c" * 20, PH2), _nhap("c1", phien=PHIEN), truoc=BAT.replace("true", "false"))
    # Trường chưa bật thì khoá đầu vẫn thêm được như trước, và mã còn lại hết hiệu lực.
    assert [_ma(x) for x in r[2:4]] == [None, None]
    r = _sv(pg, ADMIN, _bat("can_bo"), _cap("c1"), _them("c1", "c" * 20, PH2), _nhap("c1"), _them("c1", "c" * 20, PHIEN),
            _nhap("c1", phien=PHIEN), _them("c1", "c" * 20, PH2), _nhap("c1"))
    assert [_ma(x) for x in r[2:]] == [None, None, "pk_can_ma_dang_ky", None, "pk_can_ma_dang_ky", "pk_ma_dang_ky_sai", None, "pk_ma_dang_ky_sai"]


def test_ma_sai_het_han_cua_nguoi_khac_va_gioi_han_lan_thu(pg):  # noqa: F811
    cap = ADMIN + _cap("c1")
    assert _ma(_sv(pg, cap, _nhap("c1", "00" * 32))[-1]) == "pk_ma_dang_ky_sai"
    assert _ma(_sv(pg, cap, _nhap("a2"))[-1]) == "pk_ma_dang_ky_sai"
    assert _ma(_sv(pg, cap, "update public.passkey_ma_dang_ky set het_luc = now();", _nhap("c1"))[-1]) == "pk_ma_dang_ky_sai"
    r = _sv(pg, cap, _nhap("c1", "00" * 32) * 5, _nhap("c1"))
    assert _ma(r[-1]) == "pk_thu_qua_nhieu"
    # Mã mới thay mã cũ.
    assert _ma(_sv(pg, cap, _cap("c1", bam="cd" * 32), _nhap("c1"))[-1]) == "pk_ma_dang_ky_sai"


def test_nhap_ma_khong_mo_quyen_nao_khac(pg):  # noqa: F811
    bc = "bang-chung-moi"
    phien = hashlib.sha256(bc.encode()).hexdigest()
    truoc = "set local role service_role; " + ADMIN + _bat("can_bo") + _cap("c1") + _nhap("c1", phien=phien) + " reset role;"
    assert _uid(pg, truoc, "c1", bc) == "bi_giu"


def test_ma_het_sau_nua_gio_ke_tu_luc_nhap(pg):  # noqa: F811
    hoi = "select (het_luc <= now() + interval '30 minutes')::text from public.passkey_ma_dang_ky;"
    assert _lay(pg, ADMIN, _cap("c1"), hoi=hoi) == "false"
    assert _lay(pg, ADMIN, _cap("c1"), _nhap("c1"), hoi=hoi) == "true"


@pytest.mark.parametrize("ten, lenh, ma", [
    ("chua xac nhan", _cap("c1", phien="00" * 32), "pk_can_xac_nhan"),
    ("giao vien cap cho quan tri", _them("c1", "c" * 20) + _cap("a1", boi="c1"), "khong_du_quyen"),
    ("quan tri truong khac", _them("a2", "d" * 20) + _cap("c1", boi="a2"), "khong_du_quyen"),
    ("tu cap cho minh", _cap("a1", dat_lai="true"), "pk_khong_tu_cap"),
    ("hoc sinh", _cap("s1"), "pk_khong_phai_can_bo"),
    ("nguoi ngoai truong", _cap("a2"), "pk_khong_phai_can_bo"),
    ("da co khoa ma khong noi dat lai", _them("c1", "c" * 20, PH2) + _cap("c1"), "pk_nguoi_da_co_khoa"),
])
def test_ai_cap_duoc_ma_cho_ai(pg, ten, lenh, ma):  # noqa: F811
    assert _ma(_sv(pg, ADMIN, lenh)[-1]) == ma, ten


@pytest.mark.parametrize("truoc", [
    _cb("z1", ORG1),
    _cb("c1", ORG2) + "insert into public.passkey_truong (org_id, bat) values ('%s', true); " % ORG2,
])
def test_mot_truong_khong_dat_lai_nguoi_cua_noi_khac(pg, truoc):  # noqa: F811
    ai = "z1" if U["z1"] in truoc else "c1"
    for dat_lai in ("false", "true"):
        r = _sv(pg, ADMIN, _them(ai, "c" * 20, PH2) if ai == "z1" else "", _cap(ai, dat_lai=dat_lai), truoc=truoc)
        assert _ma(r[-1]) == "pk_ngoai_truong"


def test_dat_lai_bo_moi_thu_cu_ghi_nhat_ky_va_bao(pg):  # noqa: F811
    co = _them("c1", "c" * 20, PH2) + "select app.pk_tao_ma('%s','%s',array['%s'])::text;" % (U["c1"], PH2, "aa" * 32)
    hoi = ("select (select count(*) from public.passkey where user_id = '{u}') || ' ' || "
           "(select count(*) from public.passkey_ma_du_phong where user_id = '{u}') || ' ' || "
           "(select count(*) from public.passkey_bang_chung where user_id = '{u}') || ' ' || "
           "(select string_agg(action, ',') from public.audit_log where entity_id = '{u}' and actor_id = '{a}' and action like '%passkey') || ' ' || "
           "(select string_agg(kind, ',' order by kind) from public.notification where user_id = '{u}' and kind like 'passkey%');").format(u=U["c1"], a=U["a1"])
    assert _lay(pg, ADMIN, co, _cap("c1", dat_lai="true"), hoi=hoi) == "0 0 0 dat_lai_passkey passkey_dat_lai,passkey_them"


def test_thong_bao_khi_go_khoa_dung_ma_va_cap_ma(pg):  # noqa: F811
    hoi = "select string_agg(kind, ',' order by kind) from public.notification where user_id = '%s';"
    bam = "aa" * 32
    dung = ADMIN + "select app.pk_tao_ma('{0}','{1}',array['{2}'])::text; select app.pk_dung_ma('{0}','{3}','{2}')::text;".format(U["a1"], PHIEN, bam, PH2)
    dung += "select app.pk_go_khoa('%s','%s',(select id from public.passkey where credential_id = '%s'))::text;" % (U["a1"], PHIEN, "a" * 20)
    assert _lay(pg, dung, hoi=hoi % U["a1"]).split(",") == ["passkey_go", "passkey_ma", "passkey_them", "passkey_them"]
    assert _lay(pg, ADMIN, _cap("c1"), hoi=hoi % U["c1"]) == "passkey_ma_dang_ky"


def test_bat_cho_quan_tri_truoc_roi_moi_can_bo(pg):  # noqa: F811
    vai = "set local role service_role; "
    truoc = vai + ADMIN + _bat("quan_tri") + " reset role;"
    assert _uid(pg, truoc, "a1") == "bi_giu"
    assert _uid(pg, truoc, "c1").splitlines()[-1] == U["c1"]
    assert _uid(pg, vai + ADMIN + _bat("quan_tri") + _bat("can_bo") + " reset role;", "c1") == "bi_giu"
    assert _uid(pg, vai + ADMIN + _bat("can_bo") + _bat("can_bo", "false") + " reset role;", "a1").splitlines()[-1] == U["a1"]
    assert _ma(_sv(pg, ADMIN, _bat("ca_the_gioi"))[-1]) == "du_lieu_sai"


def test_trang_cua_quan_tri_chi_can_bo_va_khong_lo_khoa(pg):  # noqa: F811
    doc = "select app.pk_doc_truong('%s','%s','%s')::text;"
    d = _sv(pg, ADMIN, _cap("c1"), doc % (U["a1"], PHIEN, ORG1))[-1]["data"]
    assert d["bat"] is False and d["pham_vi"] == "quan_tri"
    nguoi = {x["id"]: x for x in d["nguoi"]}
    assert U["s1"] not in nguoi and U["a2"] not in nguoi
    assert d["nguoi"][0]["quan_tri"] is True
    assert nguoi[U["a1"]]["so_khoa"] == 2 and nguoi[U["a1"]]["toi"] is True
    assert nguoi[U["c1"]]["ma_het_luc"] and set(nguoi[U["c1"]]) == {"id", "ten", "email", "quan_tri", "toi", "so_khoa", "ma_het_luc"}
    assert _ma(_sv(pg, ADMIN, doc % (U["a1"], PH2, ORG1))[-1]) == "pk_can_xac_nhan"
    assert _ma(_sv(pg, ADMIN, doc % (U["a1"], PHIEN, ORG2))[-1]) == "khong_du_quyen"


def test_trang_thai_cho_biet_da_nhap_ma_o_dung_phien(pg):  # noqa: F811
    hoi = "select app.pk_trang_thai('%s','%s')::text;"
    r = _sv(pg, ADMIN, _cap("c1"), _nhap("c1"), hoi % (U["c1"], PH2), hoi % (U["c1"], PHIEN))
    assert [x["data"]["da_nhap_ma"] for x in r[-2:]] == [True, False]


def test_nguoi_van_hanh_dat_lai_va_ma_dung_duoc(pg):  # noqa: F811
    lenh = ("begin; set local role service_role; %s reset role; create temp table m on commit drop as "
            "select replace(app.pk_van_hanh_dat_lai((select email from neon_auth.\"user\" where id = '%s')), '-', '') as ma; "
            "select ma from m; grant select on m to service_role; set local role service_role; "
            "select app.pk_dung_ma_dang_ky('%s','%s',(select encode(sha256(convert_to('%s:' || ma, 'UTF8')), 'hex') from m))::text; rollback;"
            % (ADMIN, U["a1"], U["a1"], PH2, U["a1"]))
    rc, out, err = pg.psql(lenh)
    assert rc == 0, err
    dong = out.splitlines()
    assert len(dong[-2]) == 16 and '"ok": true' in dong[-1]


@pytest.mark.parametrize("vai", ["c1", "a1", "z1"])
def test_vai_api_khong_goi_duoc_ham_moi(pg, vai):  # noqa: F811
    for lenh in ("select * from public.passkey_ma_dang_ky", _cap("c1", boi=vai).rstrip(";"), _nhap(vai).rstrip(";"),
                 "select public.pk1_thu_passkey(10)", "select app.pk_van_hanh_dat_lai('x')"):
        rc, _, err = pg.as_actor(vai, lenh + ";")
        assert rc != 0 and "permission denied" in err, lenh
    rc, _, err = pg.psql("begin; set local role service_role; select app.pk_van_hanh_dat_lai('x'); rollback;")
    assert rc != 0 and "permission denied" in err


def test_thu_gui_mot_lan_va_khong_qua_ba_muoi(pg):  # noqa: F811
    thu = "select jsonb_build_object('thu', public.pk1_thu_passkey(100))::text;"
    xm = "update neon_auth.\"user\" set \"emailVerified\" = true where id = '%s'; delete from public.email_quota; " % U["c1"]
    nhieu = "insert into public.notification (user_id, kind) select '%s', 'passkey_them' from generate_series(1, 40); " % U["c1"]
    r = _sv(pg, thu, thu, truoc=xm + nhieu)
    assert len(r[0]["thu"]) == 30 and r[1]["thu"] == []
    assert set(r[0]["thu"][0]) >= {"id", "kind", "email"}


def test_tin_cua_minh_doc_duoc_trong_ung_dung(pg):  # noqa: F811
    truoc = "set local role service_role; " + ADMIN + _cap("c1") + " reset role;"
    out = _chay(pg, truoc, _nhu("c1"), "select public.thong_bao_cua_toi(5)::text;")
    assert "passkey_ma_dang_ky" in out.splitlines()[-1]


def test_chay_lai_ca_ba_migration_van_nhu_cu(pg):  # noqa: F811
    goc = Path(__file__).resolve().parent.parent / "web" / "neon" / "migrations"
    sql = "\n".join((goc / t).read_text(encoding="utf-8") for t in
                    ("20261230100000_pk1_passkey.sql", "20261230110000_pk1b_chan.sql", "20261231110000_pk1c_van_hanh.sql"))
    rc, out, err = pg.psql("begin;\n%s\nselect string_agg(p.oid::regprocedure::text || '=' || has_function_privilege('service_role', p.oid, 'execute'), ' ') "
                           "from pg_proc p where p.proname in ('pk_bat_truong', 'pk_van_hanh_dat_lai');\nrollback;" % sql)
    assert rc == 0, err
    assert "pk_van_hanh_dat_lai(text)=false" in out and out.count("pk_bat_truong(") == 1, out
