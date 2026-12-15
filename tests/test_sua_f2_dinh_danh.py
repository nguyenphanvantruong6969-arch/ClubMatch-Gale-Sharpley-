# -*- coding: utf-8 -*-
"""F2 (S1-S5, S12, B10-B12, I8, A7): sua danh tinh va truy cap, migration 20261214020000_sua_f2_danh_tinh.sql.

Fixture W2: o1 khong thuoc truong nao (email o1@t.test), s1 hoc sinh O1, p1 phu huynh cua s1, a1 admin O1, z1 PA.
Ma moi AAAAAAAAAA (hoc sinh, O1, 1 luot). Moi lan thu nam trong BEGIN ... ROLLBACK; cac ca chay dua (B10-B12) dung CSDL
tam tao tu ban dump.
"""
import json
import subprocess
import time
import uuid

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma
from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

XAC_MINH = "update neon_auth.\"user\" set \"emailVerified\" = true;"
BANG = "public.lan_thu_that_bai"


def _goi(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return [json.loads(x) for x in out.splitlines() if x.startswith(("{", "["))]


def _dong(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return out.splitlines()


def _sai_ma_moi(n):
    return "".join("select public.tham_gia('ZZZZZZZZZ%d')::text;" % (i % 10) for i in range(n))


# ------------------------------------------------------------------ S2: gioi han thu ma moi
def test_ma_moi_sai_5_lan_thi_khoa_luot_thu_6(pg):  # noqa: F811
    kq = _goi(pg, "o1", "", _sai_ma_moi(5) + "select public.tham_gia('AAAAAAAAAA')::text;")
    assert [_ma(k) for k in kq[:5]] == ["ma_moi_sai"] * 5
    assert _ma(kq[5]) == "qua_nhieu_lan_thu"


def test_that_bai_con_lai_sau_khi_ham_tra_ve(pg):  # noqa: F811
    d = _dong(pg, "o1", "", _sai_ma_moi(3) + "reset role; select kind || ':' || fails from %s where user_id = '%s';" % (BANG, U["o1"]))
    assert d[-1] == "ma_moi:3"


def test_ma_moi_dung_van_vao_duoc_khi_chua_du_5_lan(pg):  # noqa: F811
    kq = _goi(pg, "o1", "", _sai_ma_moi(4) + "select public.tham_gia('AAAAAAAAAA')::text;")
    assert kq[4]["ok"]


def test_gioi_han_theo_nguoi_dung_va_theo_loai(pg):  # noqa: F811
    doi = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U["s2"]
    kq = _goi(pg, "o1", "", _sai_ma_moi(5) + doi + "select public.tham_gia('ZZZZZZZZZ1')::text;"
              + "select public.lien_ket_phu_huynh('ABCDEFGH', true)::text;")
    assert _ma(kq[5]) == "ma_moi_sai"  # nguoi khac: chua bi khoa
    kq = _goi(pg, "o1", "", _sai_ma_moi(5) + "select public.lien_ket_phu_huynh('ABCDEFGH', true)::text;")
    assert _ma(kq[5]) == "ma_ph_khong_hop_le"  # loai khac: chua bi khoa


def test_cua_so_mot_gio_that_bai_cu_khong_tinh(pg):  # noqa: F811
    # SUA-F3 K2: cua so la 60 phut truot theo khoi 10 phut (phu toi ~70 phut); khoi bat dau truoc do 80 phut thi khong tinh.
    cu = ("insert into %s (user_id, kind, window_start, fails) values ('%s', 'ma_moi', "
          "to_timestamp(floor(extract(epoch from now() - interval '80 minutes') / 600) * 600), 5);" % (BANG, U["o1"]))
    assert _goi(pg, "o1", cu, "select public.tham_gia('AAAAAAAAAA')::text;")[0]["ok"]


def test_bang_gioi_han_khong_ghi_doc_thang(pg):  # noqa: F811
    for sql in ("select * from %s;" % BANG, "insert into %s (user_id, kind, window_start, fails) values ('%s', 'ma_moi', now(), 0);"
                % (BANG, U["o1"]), "update %s set fails = 0;" % BANG, "delete from %s;" % BANG):
        rc, _, err = _as(pg, "o1", "", sql)
        assert rc != 0 and "permission denied" in err, sql


def test_chi_doc_khong_ghi_that_bai_nhung_van_tra_ma(pg):  # noqa: F811
    kq = _goi(pg, "o1", BAT_CHI_DOC, "select public.tham_gia('ZZZZZZZZZ1')::text;")
    assert _ma(kq[0]) == "ma_moi_sai"


# ------------------------------------------------------------------ S1: D5 mot ma loi chung va gioi han
def _co_ma(hs="s1"):
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
            "perform public.tao_ma_phu_huynh('%s'); end $$; reset role; "
            "do $$ begin perform set_config('d5.ma', (select ma from public.parent_link_code "
            "order by created_at desc limit 1), true); end $$; " % (U[hs], ORG1))


MA = "current_setting('d5.ma')"


def _lk(dong_y="true", ma=MA):
    return "select public.lien_ket_phu_huynh(%s, %s)::text;" % (ma, dong_y)


def test_d5_sai_dung_het_han_deu_mot_ma(pg):  # noqa: F811
    assert _ma(_goi(pg, "o1", _co_ma(), _lk(ma="'ABCDEFGH'"))[0]) == "ma_ph_khong_hop_le"
    assert _ma(_goi(pg, "o1", _co_ma(), _lk(ma="'abc'"))[0]) == "ma_ph_khong_hop_le"
    kq = _goi(pg, "o1", _co_ma(), _lk() + _lk())
    assert kq[0]["ok"] and _ma(kq[1]) == "ma_ph_khong_hop_le"  # da dung
    het = _co_ma() + "update public.parent_link_code set het_han = now() - interval '1 minute';"
    assert _ma(_goi(pg, "o1", het, _lk())[0]) == "ma_ph_khong_hop_le"  # het han
    huy = _co_ma() + "update public.parent_link_code set huy_at = now();"
    assert _ma(_goi(pg, "o1", huy, _lk())[0]) == "ma_ph_khong_hop_le"  # da huy


def test_d5_khong_hoi_dap_cho_nguoi_do_ma(pg):  # noqa: F811
    """Chua dong y: ma dung hay sai deu tra can_dong_y, khong lo ma co that hay khong."""
    assert _ma(_goi(pg, "o1", _co_ma(), _lk("false"))[0]) == "can_dong_y"
    assert _ma(_goi(pg, "o1", _co_ma(), _lk("false", "'ABCDEFGH'"))[0]) == "can_dong_y"


def test_d5_5_lan_sai_thi_khoa_ke_ca_ma_dung(pg):  # noqa: F811
    sai = "".join(_lk(ma="'ABCDEFG%d'" % (i % 8 + 2)) for i in range(5))
    kq = _goi(pg, "o1", _co_ma(), sai + _lk())
    assert [_ma(k) for k in kq[:5]] == ["ma_ph_khong_hop_le"] * 5
    assert _ma(kq[5]) == "qua_nhieu_lan_thu"
    d = _dong(pg, "o1", _co_ma(), sai + "reset role; select kind || ':' || fails from %s;" % BANG)
    assert d[-1] == "ma_phu_huynh:5"


# ------------------------------------------------------------------ S2: ma moi het han mac dinh 30 ngay
def test_ma_moi_moi_co_han_30_ngay_ma_cu_giu_nguyen(pg):  # noqa: F811
    rc, out, err = pg.psql(
        "begin; insert into public.invite (org_id, role, created_by) values ('%s', 'student', '%s'); "
        "insert into public.invite (org_id, role, created_by, expires_at) values ('%s', 'student', '%s', null); "
        "select count(*) filter (where expires_at between now() + interval '29 days' and now() + interval '31 days'), "
        "count(*) filter (where expires_at is null) from public.invite where created_by = '%s' and org_id = '%s' and code <> 'AAAAAAAAAA'; rollback;"
        % (ORG1, U["a1"], ORG1, U["a1"], U["a1"], ORG1))
    assert rc == 0, err
    assert out.splitlines()[-1] == "1|1"


# ------------------------------------------------------------------ S3: ten mien chinh xac
def _vao(pg, email, dong=""):  # noqa: F811
    pre = ("update public.organization set email_domain = 'school.edu' where id = '%s'; " % ORG1
           + XAC_MINH + "update neon_auth.\"user\" set email = '%s' where id = '%s';" % (email, U["o1"]) + dong)
    kq = _goi(pg, "o1", pre, "select public.tham_gia('AAAAAAAAAA')::text;")[0]
    assert kq["ok"], kq
    return kq["data"]["vao"][0]["status"]


@pytest.mark.parametrize("email,tt", [
    ("a@school.edu", "active"),
    ("A@SCHOOL.EDU", "active"),
    ("a@evil.com@school.edu", "pending"),
    ("a@mail.school.edu", "pending"),
    ("a@evilschool.edu", "pending"),
    ("a@school.edu.evil.com", "pending"),
])
def test_ten_mien_so_sanh_chinh_xac(pg, email, tt):  # noqa: F811
    assert _vao(pg, email) == tt


# ------------------------------------------------------------------ A7: danh sach cho san da co nguoi nhan
def test_dong_danh_sach_da_co_nguoi_nhan_khac_thi_khong_khop(pg):  # noqa: F811
    dong = ("insert into public.roster_entry (org_id, email, class_name, student_code, claimed_by, claimed_at) "
            "values ('%s', 'o1@t.test', '10A9', 'R999', '%s', now());" % (ORG1, U["s2"]))
    assert _vao(pg, "o1@t.test", dong) == "pending"
    # chinh nguoi da nhan thi van khop
    dong2 = dong.replace(U["s2"], U["o1"])
    assert _vao(pg, "o1@t.test", dong2) == "active"


# ------------------------------------------------------------------ S4: ten mien chi PA doi
def test_admin_truong_khong_doi_duoc_ten_mien_pa_doi_duoc(pg):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", "update public.organization set email_domain = 'x.edu' where id = '%s';" % ORG1)
    assert rc != 0 and "platform admin" in err
    d = _dong(pg, "z1", "", "update public.organization set email_domain = 'x.edu' where id = '%s'; select email_domain from public.organization "
              "where id = '%s';" % (ORG1, ORG1))
    assert d[-1] == "x.edu"
    # admin van sua duoc truong khac (ten) va giu nguyen ten mien
    rc, _, err = _as(pg, "a1", "", "update public.organization set name = 'Doi ten' where id = '%s';" % ORG1)
    assert rc == 0, err


def test_hai_truong_khong_chung_mot_ten_mien(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; update public.organization set email_domain = 'chung.edu' where slug = 'o1'; "
                         "update public.organization set email_domain = 'chung.edu' where slug = 'o2'; rollback;")
    assert rc != 0 and "unique" in err.lower()


# ------------------------------------------------------------------ S5: dang ky truong can email da xac minh
DK = "select public.dang_ky_truong('THPT Moi', 'thpt-moi', 'Ha Noi', 'Hieu pho', 900, 'ghi chu')::text;"


def test_dang_ky_truong_can_email_xac_minh(pg):  # noqa: F811
    assert _ma(_goi(pg, "o1", "", DK)[0]) == "email_chua_xac_minh"
    assert _goi(pg, "o1", XAC_MINH, DK)[0]["ok"]


def test_pa_thay_email_va_trang_thai_xac_minh(pg):  # noqa: F811
    pre = XAC_MINH + ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
                      "perform public.dang_ky_truong('THPT Moi', 'thpt-moi', 'Ha Noi', 'Hieu pho', 900, ''); end $$; reset role;" % U["o1"])
    d = _goi(pg, "z1", pre, "select public.ds_don_dang_ky('cho')::text;")[0]["data"][0]["nguoi_nop"]
    assert d["email"] == "o1@t.test" and d["email_xac_minh"] is True
    pre2 = pre + "update neon_auth.\"user\" set \"emailVerified\" = false where id = '%s';" % U["o1"]
    assert _goi(pg, "z1", pre2, "select public.ds_don_dang_ky('cho')::text;")[0]["data"][0]["nguoi_nop"]["email_xac_minh"] is False


# ------------------------------------------------------------------ I8: duong dan va ky tu la
def _dk(ten="'THPT Moi'", slug="'thpt-moi'", gc="'ghi chu'"):
    return "select public.dang_ky_truong(%s, %s, 'Ha Noi', 'Hieu pho', 900, %s)::text;" % (ten, slug, gc)


@pytest.mark.parametrize("slug", ["a", "s", "t", "join", "parent", "consent", "contact", "faq", "privacy", "terms", "research",
                                  "register-school", "sign-in", "sign-out", "notifications", "admin", "super"])
def test_slug_danh_rieng_moi(pg, slug):  # noqa: F811
    assert _ma(_goi(pg, "o1", XAC_MINH, _dk(slug="'%s'" % slug))[0]) == "slug_sai"


@pytest.mark.parametrize("slug", ["abc-", "a--b", "thpt--moi", "x-"])
def test_slug_khong_ket_thuc_bang_gach_va_khong_gach_doi(pg, slug):  # noqa: F811
    assert _ma(_goi(pg, "o1", XAC_MINH, _dk(slug="'%s'" % slug))[0]) == "slug_sai"


@pytest.mark.parametrize("ky_tu", ["chr(8203)", "chr(8238)", "chr(8294)", "chr(65279)", "chr(7)", "chr(133)", "chr(8288)"])
def test_ten_va_ghi_chu_khong_chua_ky_tu_la(pg, ky_tu):  # noqa: F811
    assert _ma(_goi(pg, "o1", XAC_MINH, _dk(ten="'THPT' || %s || 'Moi'" % ky_tu))[0]) == "du_lieu_sai"
    assert _ma(_goi(pg, "o1", XAC_MINH, _dk(gc="'ghi' || %s || 'chu'" % ky_tu))[0]) == "du_lieu_sai"


def test_ghi_chu_cho_phep_xuong_dong_ten_thi_khong(pg):  # noqa: F811
    assert _goi(pg, "o1", XAC_MINH, _dk(gc="'dong 1' || chr(10) || 'dong 2'"))[0]["ok"]
    assert _ma(_goi(pg, "o1", XAC_MINH, _dk(ten="'THPT' || chr(10) || 'Moi'"))[0]) == "du_lieu_sai"


def test_duyet_cung_khong_nhan_duong_dan_xau(pg):  # noqa: F811
    pre = XAC_MINH + ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
                      "perform public.dang_ky_truong('THPT Moi', 'thpt-moi', 'Ha Noi', 'Hieu pho', 900, ''); end $$; reset role;" % U["o1"])
    don = "(select id from public.school_application order by created_at desc limit 1)"
    for slug in ("abc-", "a--b", "join"):
        assert _ma(_goi(pg, "z1", pre, "select public.duyet_dang_ky_truong(%s, '%s')::text;" % (don, slug))[0]) == "slug_sai"


# ------------------------------------------------------------------ S12: bo lien ket
def test_bo_lien_ket_bao_ben_kia_va_ghi_rut_dong_y(pg):  # noqa: F811
    for ai, nhan in (("o1", "s1"), ("s1", "o1")):
        chuyen = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U[ai]
        kq = _goi(pg, "o1", _co_ma(), _lk() + chuyen + "select public.bo_lien_ket_phu_huynh('%s', '%s')::text;" % (U["o1"], U["s1"]))
        assert kq[0]["ok"] and kq[1]["ok"]
        d = _dong(pg, "o1", _co_ma(), _lk() + chuyen + "select public.bo_lien_ket_phu_huynh('%s', '%s'); reset role; "
                  "select count(*) from public.notification where user_id = '%s' and kind = 'phu_huynh_bo_lien_ket';"
                  "select count(*) from public.notification where user_id = '%s' and kind = 'phu_huynh_bo_lien_ket';"
                  "select count(*) from public.consent where user_id = '%s' and kind = 'parent' and revoked_at is not null;"
                  "select count(*) from public.consent where user_id = '%s' and kind = 'parent' and revoked_at is null;"
                  "select count(*) from public.audit_log where action = 'rut_dong_y_phu_huynh';"
                  % (U["o1"], U["s1"], U[nhan], U[ai], U["o1"], U["o1"]))
        assert d[-5:] == ["1", "0", "1", "0", "1"], (ai, d)


def test_bo_lien_ket_khong_co_dong_y_van_chay(pg):  # noqa: F811
    """p1 la phu huynh cua s1 tu fixture (khong co dong y 'parent')."""
    kq = _goi(pg, "p1", "", "select public.bo_lien_ket_phu_huynh('%s', '%s')::text;" % (U["p1"], U["s1"]))
    assert kq[0]["ok"]


def test_dong_y_chi_them_chi_duoc_rut_mot_lan(pg):  # noqa: F811
    pre = _co_ma() + ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U["o1"]) + _lk() + "reset role;"
    for sua in ("update public.consent set accepted_at = now() - interval '1 day' where kind = 'parent';",
                "update public.consent set version = 'x' where kind = 'parent';",
                "update public.consent set revoked_at = null where kind = 'parent' and revoked_at is not null;"):
        rc, _, err = pg.psql("begin; " + XAC_MINH + pre + "update public.consent set revoked_at = now() where kind = 'parent'; " + sua + " rollback;")
        assert rc != 0 and "consent" in err, sua


# ------------------------------------------------------------------ S10: chan chi doc chi ap dung cho nguoi co JWT
def test_chan_chi_doc_chi_ap_dung_cho_jwt(pg):  # noqa: F811
    ghi = "update public.profile set full_name = 'May chu' where user_id = '%s';" % U["s1"]
    rc, out, err = pg.psql("begin; %s set local role service_role; %s select full_name from public.profile where user_id = '%s'; rollback;"
                           % (BAT_CHI_DOC, ghi, U["s1"]))
    assert rc == 0, err  # service_role (viec cua may chu, khong JWT) van ghi duoc khi chi doc: co chu dich, da ghi trong migration
    assert out.splitlines()[-1] == "May chu"
    rc, _, err = _as(pg, "s1", BAT_CHI_DOC, ghi)
    assert rc != 0 and "che_do_chi_doc" in err


# ------------------------------------------------------------------ B10-B12: chay dua (CSDL tam)
@pytest.fixture()
def csdl_tam(pg, tmp_path):  # noqa: F811
    env = dict(pg.env)
    db = "f2_" + uuid.uuid4().hex[:8]
    dump = str(tmp_path / "csdl.dump")
    r = subprocess.run(["pg_dump", "--format=custom", "--no-owner", "--file", dump, pg.db], capture_output=True, text=True, env=env)
    assert r.returncode == 0, r.stderr
    assert subprocess.run(["psql", "-X", "-q", "-d", "postgres", "-c", "create database %s" % db], env=env).returncode == 0
    try:
        subprocess.run(["pg_restore", "--no-owner", "--dbname", db, dump], capture_output=True, env=env)
        yield env, db
    finally:
        subprocess.run(["psql", "-X", "-q", "-d", "postgres", "-c", "drop database if exists %s with (force)" % db], capture_output=True, env=env)


def _chay(env, db, sql):
    return subprocess.run(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], capture_output=True, text=True, env=env)


def _dua(env, db, giu, goi_sau, vai="o1", cho=1.5):
    """Phien A giu giao dich mo `giu` roi nghi 4 giay; phien B (sau `cho` giay) chay `goi_sau` voi vai `vai`."""
    a = subprocess.Popen(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db, "-c",
                          "begin; %s select pg_sleep(4); commit;" % giu], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
    time.sleep(cho)
    b = _chay(env, db, "begin; set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; %s commit;"
              % (U[vai], goi_sau))
    ra = a.communicate()
    assert a.returncode == 0, ra[1]
    return b


def test_b10_trung_duong_dan_luc_duyet_tra_slug_da_dung(csdl_tam):
    env, db = csdl_tam
    assert _chay(env, db, XAC_MINH + "insert into public.school_application (applicant_id, ten_truong, slug, tinh, chuc_vu, so_hoc_sinh) "
                 "values ('%s', 'THPT Dua', 'dua-nhau', 'HN', 'Hieu pho', 100);" % U["o1"]).returncode == 0
    giu = "insert into public.organization (name, slug, status) values ('Chen ngang', 'dua-nhau', 'active');"
    b = _dua(env, db, giu, "select public.duyet_dang_ky_truong((select id from public.school_application where slug = 'dua-nhau'))::text;", vai="z1")
    assert b.returncode == 0, b.stderr
    assert json.loads(b.stdout.splitlines()[-1])["errors"][0]["code"] == "slug_da_dung"


def test_b11_don_cho_thu_hai_tra_da_co_don_cho_khong_phai_slug(csdl_tam):
    env, db = csdl_tam
    assert _chay(env, db, XAC_MINH).returncode == 0
    giu = ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
           "select public.dang_ky_truong('THPT Mot', 'dua-mot', 'HN', 'Hieu pho', 100, ''); reset role;" % U["o1"])
    b = _dua(env, db, giu, "select public.dang_ky_truong('THPT Hai', 'dua-hai', 'HN', 'Hieu pho', 100, '')::text;", vai="o1")
    assert b.returncode == 0, b.stderr
    assert json.loads(b.stdout.splitlines()[-1])["errors"][0]["code"] == "da_co_don_cho"


def test_b12_tao_ma_phu_huynh_khong_vuot_5_khi_chay_dua(csdl_tam):
    env, db = csdl_tam
    cu = "".join("insert into public.parent_link_code (org_id, student_user_id, ma, het_han) values ('%s', '%s', 'ABCDEFG%d', now() + interval '1 day');"
                 % (ORG1, U["s1"], i + 2) for i in range(4))
    assert _chay(env, db, cu).returncode == 0
    giu = ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
           "select public.tao_ma_phu_huynh('%s'); reset role;" % (U["s1"], ORG1))
    b = _dua(env, db, giu, "select public.tao_ma_phu_huynh('%s')::text;" % ORG1, vai="s1")
    assert b.returncode == 0, b.stderr
    assert json.loads(b.stdout.splitlines()[-1])["errors"][0]["code"] == "qua_nhieu_ma"
    r = _chay(env, db, "select count(*) from public.parent_link_code where student_user_id = '%s' and used_at is null and huy_at is null;" % U["s1"])
    assert r.stdout.strip() == "5"


def _phien_that(env, db, uid, sql):
    return subprocess.Popen(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db, "-c",
                             "begin; set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); %s commit;" % (uid, sql)],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)


def test_gioi_han_song_song_khong_qua_5_lan_doan_va_that_bai_duoc_giu_sau_commit(csdl_tam):
    """Nhieu ket noi that, moi cai mot giao dich da commit: tong so lan doan sai duoc chap nhan toi da 5; dong that bai con lai sau commit."""
    env, db = csdl_tam
    ps = [_phien_that(env, db, U["o1"], "select public.tham_gia('ZZZZZZZZZ1')::text;") for _ in range(10)]
    ma = []
    for p in ps:
        out, err = p.communicate()
        assert p.returncode == 0, err
        ma.append(json.loads([x for x in out.splitlines() if x.startswith("{")][-1])["errors"][0]["code"])
    assert ma.count("ma_moi_sai") == 5 and ma.count("qua_nhieu_lan_thu") == 5, ma
    r = _chay(env, db, "select kind || ':' || fails from public.lan_thu_that_bai where user_id = '%s';" % U["o1"])
    assert r.stdout.strip() == "ma_moi:5"


def test_gioi_han_song_song_ma_phu_huynh(csdl_tam):
    env, db = csdl_tam
    ps = [_phien_that(env, db, U["o1"], "select public.lien_ket_phu_huynh('ABCDEFGH', true)::text;") for _ in range(8)]
    ma = []
    for p in ps:
        out, err = p.communicate()
        assert p.returncode == 0, err
        ma.append(json.loads([x for x in out.splitlines() if x.startswith("{")][-1])["errors"][0]["code"])
    assert ma.count("ma_ph_khong_hop_le") == 5 and ma.count("qua_nhieu_lan_thu") == 3, ma


def test_ten_truong_khong_chua_ky_tu_la_ke_ca_admin_doi_ten(pg):  # noqa: F811
    for ai in ("a1", "z1"):
        rc, _, err = _as(pg, ai, "", "update public.organization set name = 'Truong' || chr(8203) || 'X' where id = '%s';" % ORG1)
        assert rc != 0 and "ky tu" in err, ai
    rc, _, err = _as(pg, "a1", "", "update public.organization set name = 'Truong Moi' where id = '%s';" % ORG1)
    assert rc == 0, err
