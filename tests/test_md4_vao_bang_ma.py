# -*- coding: utf-8 -*-
"""MD4: app.md4_vao / md4_gioi_han / md4_ghi_that_bai. Nguoi dung bong tao bang SQL; gioi han tan suat bang Postgres.

Fixture W2: a1 admin O1, s1 hoc sinh O1 (email that s1@t.test). Moi lan thu: BEGIN ... ROLLBACK, goi bang service_role.
"""
import json

import pytest
from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

R_HS = "00000000-0000-0000-0000-0000000d0001"
R_GV = "00000000-0000-0000-0000-0000000d0002"
R_S1 = "00000000-0000-0000-0000-0000000d0003"   # dong co email cua s1 (da nhan bang email that)
MK = "ab" * 16 + ":" + "cd" * 64                 # dang bam scrypt kieu Better Auth (gia)
MK2 = "ef" * 16 + ":" + "01" * 64


def bam(i):
    return "'\\x%s'::bytea" % (("%02x" % i) * 32)


NAP = """
insert into public.roster_entry (id, org_id, email, full_name, class_name, student_code, vai_tro, claimed_by) values
  ('%(HS)s', '%(O1)s', null, 'Hoc sinh ma', '10A1', 'HS700', 'student', null),
  ('%(GV)s', '%(O1)s', null, 'Co giao ma', null, 'GV700', 'teacher', null),
  ('%(S1)s', '%(O1)s', 's1@t.test', 'S mot', '10A1', 'S001', 'student', '%(s1)s');
insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values
  ('%(O1)s', '%(HS)s', %(b1)s, 'AAAA'), ('%(O1)s', '%(GV)s', %(b2)s, 'BBBB'), ('%(O1)s', '%(S1)s', %(b3)s, 'CCCC');
""" % dict(HS=R_HS, GV=R_GV, S1=R_S1, O1=ORG1, s1=U["s1"], b1=bam(1), b2=bam(2), b3=bam(3))


def vao(b, ip="ip1", mk=MK, moi=False, xm=False):
    return "app.md4_vao(%s, '%s', '%s', %s, %s)" % (b, ip, mk, "true" if moi else "false", "true" if xm else "false")


def _sv(pg, body, pre=""):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s set local role service_role; %s rollback;" % (NAP, pre, body))
    assert rc == 0, err
    return out.splitlines()


J = json.loads


def test_lan_dau_tao_nguoi_dung_bong_va_membership(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; reset role;"
                  "select u.email ~ '^[0-9a-f-]{36}@ma[.]clubmatch[.]invalid$' and u.id::text <> split_part(u.email, '@', 1) "
                  "and not u.\"emailVerified\" and a.password = '%s' and a.\"providerId\" = 'credential' "
                  "from public.roster_entry e join neon_auth.\"user\" u on u.id = e.claimed_by "
                  "join neon_auth.account a on a.\"userId\" = u.id where e.id = '%s';"
                  "select m.role || ':' || m.status || ':' || m.class_name || ':' || m.student_code from public.membership m "
                  "join public.roster_entry e on e.claimed_by = m.user_id where e.id = '%s';"
                  "select (user_id = (select claimed_by from public.roster_entry where id = '%s'))::text || ':' || "
                  "(dung_lan_cuoi is not null)::text from public.ma_dang_nhap where roster_id = '%s';"
                  % (vao(bam(1)), MK, R_HS, R_HS, R_HS, R_HS))
    kq = J(out[0])
    assert kq["ok"] and kq["data"]["vai"] == "student" and kq["data"]["org"] == "o1"
    assert kq["data"]["tai_khoan_moi"] is True and kq["data"]["lan_dau_ma"] is True
    assert kq["data"]["email"].endswith("@ma.clubmatch.invalid")
    assert out[1:] == ["t", "student:active:10A1:HS700", "true:true"]


def test_giao_vien_thanh_club_staff(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; reset role; select m.role || ':' || coalesce(m.class_name, '-') from public.membership m "
                  "join public.roster_entry e on e.claimed_by = m.user_id where e.id = '%s';" % (vao(bam(2)), R_GV))
    assert J(out[0])["data"]["vai"] == "club_staff"
    assert out[1] == "club_staff:-"


def test_lan_sau_dung_lai_nguoi_dung_khong_doi_mat_khau(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text; reset role;"
                  "select count(*) from neon_auth.\"user\" where email like '%%@ma.clubmatch.invalid';"
                  "select password from neon_auth.account a join public.roster_entry e on e.claimed_by = a.\"userId\" where e.id = '%s';"
                  % (vao(bam(1)), vao(bam(1), mk=MK2), R_HS))
    a, b = J(out[0]), J(out[1])
    assert b["ok"] and b["data"]["email"] == a["data"]["email"] and b["data"]["tai_khoan_moi"] is False
    assert b["data"]["lan_dau_ma"] is False
    assert out[2:] == ["1", MK]


def test_cap_lai_dat_mat_khau_moi_va_xoa_phien(pg):  # noqa: F811
    cap_lai = ("update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where roster_id = '%s';"
               "insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y) values ('%s', '%s', %s, 'DDDD');"
               % (R_HS, ORG1, R_HS, bam(9)))
    out = _sv(pg, "select %s::text; reset role;"
                  "insert into neon_auth.session (\"userId\") select claimed_by from public.roster_entry where id = '%s';"
                  "%s set local role service_role; select %s::text; select %s::text; reset role;"
                  "select count(*) from neon_auth.session s join public.roster_entry e on e.claimed_by = s.\"userId\" where e.id = '%s';"
                  "select password from neon_auth.account a join public.roster_entry e on e.claimed_by = a.\"userId\" where e.id = '%s';"
                  % (vao(bam(1)), R_HS, cap_lai, vao(bam(1), ip="ip2"), vao(bam(9), mk=MK2, moi=True), R_HS, R_HS))
    assert J(out[1])["errors"][0]["code"] == "ma_sai"           # ma cu da thu hoi
    moi = J(out[2])
    assert moi["ok"] and moi["data"]["email"] == J(out[0])["data"]["email"] and moi["data"]["lan_dau_ma"] is True
    assert out[3:] == ["0", MK2]


def test_dong_da_nhan_bang_email_that_khong_bi_chiem(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; reset role; select count(*) from neon_auth.account where \"userId\" = '%s';"
                  % (vao(bam(3)), U["s1"]))
    assert J(out[0])["errors"][0]["code"] == "da_co_tai_khoan"
    assert out[1] == "0"


def test_ma_sai_va_ma_thu_hoi_cung_mot_loi(pg):  # noqa: F811
    out = _sv(pg, "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where roster_id = '%s';"
                  "select %s::text; select %s::text;" % (R_GV, vao(bam(77)), vao(bam(2))))
    assert J(out[0])["errors"][0]["code"] == "ma_sai" and J(out[1])["errors"][0]["code"] == "ma_sai"


def test_1000_lan_do_sai_bi_chan_nhung_ma_dung_da_xac_minh_van_vao(pg):  # noqa: F811
    """GL9: qua 100 lan sai, ma sai van bi tu choi va ma dung CHUA qua Turnstile van bi chan; chi ma dung da xac minh vao."""
    body = ("do $$ declare i integer; c text; chan integer := 0; sai integer := 0; begin "
            "for i in 1..1000 loop "
            "c := app.md4_vao(decode(lpad(to_hex(i), 64, 'f'), 'hex'), 'ke-do', '%s', false, true) -> 'errors' -> 0 ->> 'code'; "
            "if c = 'qua_nhieu_lan_thu' then chan := chan + 1; elsif c = 'ma_sai' then sai := sai + 1; end if; "
            "end loop; raise warning 'KQ %%:%%', sai, chan; end $$;"
            "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where roster_id = '%s';"
            "select %s::text; select %s::text; reset role; select count(*) from public.nguoi_dung_bong;"
            "select app.md4_dem('ip', 'ke-do'); set local role service_role; select %s::text; select app.md4_gioi_han('ke-do')::text; select app.md4_gioi_han('ip-khac')::text;"
            % (MK, R_GV, vao(bam(2), ip="ke-do", xm=True), vao(bam(1), ip="ke-do"), vao(bam(1), ip="ke-do", xm=True)))
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (NAP, body))
    assert rc == 0, err
    assert "KQ 100:900" in err   # moi ma sai deu bi tu choi; tu lan 101 chi nhan loi gioi han
    lines = [x for x in out.splitlines() if x]
    assert J(lines[0])["errors"][0]["code"] == "qua_nhieu_lan_thu"   # ma da thu hoi: nhu ma sai, khong lo da tung ton tai
    assert J(lines[1])["errors"][0]["code"] == "qua_nhieu_lan_thu"   # ma dung chua qua Turnstile: bi chan truoc khi tra
    assert lines[2] == "0"                                           # va khong tao gi
    assert lines[3] == "1001"                                        # bo dem van dem: 1000 lan do + ma da thu hoi
    assert J(lines[4])["ok"] is True                                 # ma dung da xac minh: vao duoc
    assert J(lines[5]) == {"chan": True, "can_xac_minh": True}
    assert J(lines[6]) == {"chan": False, "can_xac_minh": True}     # IP khac khong bi chan; can Turnstile vi toan cuc >= 1000


def test_can_xac_minh_sau_3_lan_va_toan_cuc(pg):  # noqa: F811
    out = _sv(pg, "select app.md4_ghi_that_bai('x'); select app.md4_ghi_that_bai('x'); select app.md4_gioi_han('x')::text;"
                  "select app.md4_ghi_that_bai('x'); select app.md4_gioi_han('x')::text;")
    out = [x for x in out if x.startswith("{")]
    assert J(out[0]) == {"chan": False, "can_xac_minh": False}
    assert J(out[1]) == {"chan": False, "can_xac_minh": True}
    out = _sv(pg, "select app.md4_gioi_han('y')::text;",
              pre="insert into public.lan_thu_ma_dang_nhap values ('toan_cuc', '*', app.cua_so_gio(), 1000);")
    assert J(out[-1])["can_xac_minh"] is True


def test_thiet_bi_moi_bao_cho_nguoi_dung(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text; reset role;"
                  "select n.kind from public.notification n join public.roster_entry e on e.claimed_by = n.user_id where e.id = '%s';"
                  % (vao(bam(1), moi=True), vao(bam(1), moi=True), R_HS))
    assert out[2:] == ["dang_nhap_thiet_bi_moi"]   # lan tao tai khoan khong bao, lan sau tu thiet bi moi thi bao


def test_truong_chua_hoat_dong_va_chi_doc(pg):  # noqa: F811
    out = _sv(pg, "select %s::text;" % vao(bam(1)), pre="update public.organization set status = 'pending' where id = '%s';" % ORG1)
    assert J(out[0])["errors"][0]["code"] == "truong_chua_hoat_dong"
    out = _sv(pg, "select %s::text;" % vao(bam(1)), pre="update public.app_setting set read_only = true where id;")
    assert J(out[0])["errors"][0]["code"] == "che_do_chi_doc"


@pytest.mark.parametrize("mk", ["", "khong-dung-dang", "ab:cd"])
def test_mat_khau_bam_sai_dang(pg, mk):  # noqa: F811
    out = _sv(pg, "select %s::text;" % vao(bam(1), mk=mk))
    assert J(out[0])["errors"][0]["code"] == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["a1", "s1", "z1"])
def test_nguoi_dung_khong_goi_duoc(pg, actor):  # noqa: F811
    for f in (vao(bam(1)), "app.md4_gioi_han('x')", "app.md4_ghi_that_bai('x')"):
        rc, _, err = _as(pg, actor, NAP, "select %s;" % f)
        assert rc != 0 and "permission denied" in err, (actor, f, err)
    rc, _, err = _as(pg, actor, "", "select * from public.lan_thu_ma_dang_nhap;")
    assert rc != 0 and "permission denied" in err


def test_nguoi_dung_bong_dung_rls_nhu_moi_nguoi(pg):  # noqa: F811
    """Sau khi vao, JWT cua nguoi dung bong (sub = id) chi thay membership cua minh."""
    rc, out2, err = pg.psql(
        "begin; %s set local role service_role; select %s; reset role;"
        "select set_config('request.jwt.claim.sub', (select claimed_by::text from public.roster_entry where id = '%s'), true);"
        "set local role authenticated; select count(*) || ':' || min(role) from public.membership; rollback;" % (NAP, vao(bam(1)), R_HS))
    assert rc == 0, err
    assert out2.splitlines()[-1] == "1:student"


def test_khong_turnstile_thi_sau_3_lan_sai_can_xac_minh_ngay_trong_csdl(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text; select %s::text; select %s::text; select %s::text;"
                  % (vao(bam(71)), vao(bam(72)), vao(bam(73)), vao(bam(74)), vao(bam(1))))
    codes = [J(x)["errors"][0]["code"] for x in out[:4]]
    assert codes == ["ma_sai", "ma_sai", "ma_sai", "can_xac_minh"]
    assert J(out[4])["errors"][0]["code"] == "can_xac_minh"          # ca ma dung cung can xac minh
    out = _sv(pg, "select %s::text;" % vao(bam(1), xm=True),
              pre="insert into public.lan_thu_ma_dang_nhap values ('ip', 'ip1', app.cua_so_gio(), 5);")
    assert J(out[0])["ok"] is True


def test_thu_hoi_khoa_ngay_nguoi_dung_bong(pg):  # noqa: F811
    """Thu hoi (chua phat ma moi): phien bi xoa, mat khau doi thanh chuoi khong dung duoc."""
    out = _sv(pg, "select %s::text; reset role;"
                  "insert into neon_auth.session (\"userId\") select claimed_by from public.roster_entry where id = '%s';"
                  "update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where roster_id = '%s';"
                  "select count(*) from neon_auth.session s join public.roster_entry e on e.claimed_by = s.\"userId\" where e.id = '%s';"
                  "select (a.password <> '%s')::text || ':' || (a.password ~ '^[0-9a-f]{32}:[0-9a-f]{128}$')::text "
                  "from neon_auth.account a join public.roster_entry e on e.claimed_by = a.\"userId\" where e.id = '%s';"
                  % (vao(bam(1)), R_HS, R_HS, R_HS, MK, R_HS))
    assert out[-2:] == ["0", "true:true"]


def test_thu_hoi_khong_dung_tai_khoan_email_that(pg):  # noqa: F811
    pre = ("insert into neon_auth.account (\"accountId\", \"providerId\", \"userId\", password) values ('x', 'credential', '%s', 'giu');"
           "insert into neon_auth.session (\"userId\") values ('%s');"
           "update public.ma_dang_nhap set user_id = '%s' where roster_id = '%s';" % (U["s1"], U["s1"], U["s1"], R_S1))
    out = _sv(pg, "reset role; update public.ma_dang_nhap set trang_thai = 'da_thu_hoi', thu_hoi_luc = now() where roster_id = '%s';"
                  "select (select count(*) from neon_auth.session where \"userId\" = '%s') || ':' || "
                  "(select password from neon_auth.account where \"userId\" = '%s');" % (R_S1, U["s1"], U["s1"]), pre=pre)
    assert out[-1] == "1:giu"


def test_doi_email_khong_lam_mat_dau_bong(pg):  # noqa: F811
    """Nguoi dung bong tu doi email (qua Neon Auth) van duoc nhan la bong; tai khoan that thi khong."""
    out = _sv(pg, "select %s::text; reset role; update neon_auth.\"user\" set email = 'doi@vi.du' "
                  "where id = (select claimed_by from public.roster_entry where id = '%s'); set local role service_role;"
                  "select %s::text;" % (vao(bam(1)), R_HS, vao(bam(1))))
    assert J(out[-1])["ok"] is True and J(out[-1])["data"]["email"] == "doi@vi.du"


def test_da_roi_truong_khong_ghi_gi(pg):  # noqa: F811
    """Nguoi dung bong da 'left': tu choi va KHONG cap nhat dung_lan_cuoi, khong doi mat khau."""
    out = _sv(pg, "select %s::text; reset role;"
                  "update public.membership set status = 'left', left_at = now() where user_id = "
                  "(select claimed_by from public.roster_entry where id = '%s');"
                  "update public.ma_dang_nhap set dung_lan_cuoi = null where roster_id = '%s';"
                  "set local role service_role; select %s::text; reset role;"
                  "select (dung_lan_cuoi is null)::text from public.ma_dang_nhap where roster_id = '%s';"
                  % (vao(bam(1)), R_HS, R_HS, vao(bam(1), mk=MK2), R_HS))
    assert J(out[-2])["errors"][0]["code"] == "khong_con_thanh_vien"
    assert out[-1] == "true"
