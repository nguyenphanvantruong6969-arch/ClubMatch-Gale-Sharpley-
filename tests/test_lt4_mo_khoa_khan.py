# -*- coding: utf-8 -*-
"""LT4 (web): migration 20261220160000_lt4_mo_khoa_khan.sql — PA mặc định không đọc dữ liệu học sinh.

K1  Không mở khoá: PA không đọc được thành viên học sinh, hồ sơ, liên kết phụ huynh, danh sách, nhật ký của trường,
    không qua term_admin / hàm SECURITY DEFINER; vẫn đọc được dòng nhân sự (để duyệt admin trường mới).
K2  Mở khoá: chỉ PA, lý do 10-500 ký tự, chỉ đúng trường đã mở, hết hạn sau 1 giờ, đóng sớm được.
K3  Mỗi lần mở / đóng ghi audit_log; admin của trường đó thấy các lần mở, admin trường khác thì không.
Fixture W2 có sẵn khoá mở cho z1 ở O1 và O2; các test ở đây xoá chúng trong giao dịch để kiểm trạng thái mặc định.
Dữ liệu MÔ PHỎNG; mọi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json

from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401

DONG = "delete from public.mo_khoa_khan;"


def _mo(org, ly_do="Truong bao loi xep, can kiem tra"):
    return ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
            "select public.mo_khoa_khan('%s', '%s'); reset role;" % (U["z1"], org, ly_do))


def _dem(pg, truoc, sql):  # noqa: F811
    rc, out, err = _as(pg, "z1", DONG + truoc, sql)
    assert rc == 0, err
    return out.strip().splitlines()[-1]


def test_K1_mac_dinh_khong_doc_du_lieu_hoc_sinh(pg):  # noqa: F811
    for bang, dk in (("membership", "role = 'student'"), ("guardian_link", "true"), ("roster_entry", "true"),
                     ("consent", "org_id is not null"), ("audit_log", "org_id is not null")):
        assert _dem(pg, "", "select count(*) from public.%s where %s;" % (bang, dk)) == "0", bang
    assert _dem(pg, "", "select count(*) from public.profile where user_id = '%s';" % U["s1"]) == "0"
    # Chính hồ sơ của PA và dòng nhân sự vẫn thấy.
    assert _dem(pg, "", "select count(*) from public.profile where user_id = '%s';" % U["z1"]) == "1"
    assert _dem(pg, "", "select count(*) from public.membership where role = 'school_admin';") != "0"


def test_K1_ham_definer_tu_choi_khi_chua_mo(pg):  # noqa: F811
    rc, out, err = _as(pg, "z1", DONG, "select public.danh_sach_cho_duyet('%s')::text;" % ORG1)
    assert rc == 0, err
    assert json.loads(out.strip().splitlines()[-1])["errors"][0]["code"] == "khong_du_quyen"
    rc, out, err = _as(pg, "z1", DONG + "insert into public.term (id, org_id, name) values ('00000000-0000-0000-0000-0000000e4001', '%s', 'HK');" % ORG1,
                       "select public.term_admin('00000000-0000-0000-0000-0000000e4001')::text;")
    assert rc == 0 and out.strip().splitlines()[-1] == "false", err


def test_K2_mo_khoa_chi_dung_truong(pg):  # noqa: F811
    assert _dem(pg, _mo(ORG1), "select count(*) from public.membership where role = 'student' and org_id = '%s';" % ORG1) == "2"
    assert _dem(pg, _mo(ORG1), "select count(*) from public.membership where role = 'student' and org_id = '%s';" % ORG2) == "0"
    assert _dem(pg, _mo(ORG1), "select count(*) from public.profile where user_id = '%s';" % U["s1"]) == "1"
    assert _dem(pg, _mo(ORG1), "select count(*) from public.profile where user_id = '%s';" % U["s3"]) == "0"
    rc, out, err = _as(pg, "z1", DONG + _mo(ORG1), "select public.danh_sach_cho_duyet('%s')::text;" % ORG1)
    assert rc == 0 and json.loads(out.strip().splitlines()[-1])["ok"], err


def test_K2_het_han_va_dong_som(pg):  # noqa: F811
    het = _mo(ORG1) + "update public.mo_khoa_khan set mo_luc = now() - interval '2 hours', het_luc = now() - interval '1 hour';"
    assert _dem(pg, het, "select count(*) from public.membership where role = 'student';") == "0"
    dong = _mo(ORG1) + ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
                        "select public.dong_mo_khoa((select id from public.mo_khoa_khan limit 1)); reset role;" % U["z1"])
    assert _dem(pg, dong, "select count(*) from public.membership where role = 'student';") == "0"
    rc, _, err = pg.psql("begin; insert into public.mo_khoa_khan (pa_user_id, org_id, ly_do, het_luc) "
                         "values ('%s', '%s', 'qua dai mot gio day', now() + interval '2 hours'); rollback;" % (U["z1"], ORG1))
    assert rc != 0 and "check" in err


def test_K2_chi_pa_mo_va_can_ly_do(pg):  # noqa: F811
    for ai, ly_do, ma in (("a1", "Ly do du dai de mo", "khong_du_quyen"), ("z1", "ngan", "ly_do_mo_khoa"),
                          ("z1", "x" * 501, "ly_do_mo_khoa")):
        rc, out, err = _as(pg, ai, DONG, "select public.mo_khoa_khan('%s', '%s')::text;" % (ORG1, ly_do))
        assert rc == 0, err
        assert json.loads(out.strip().splitlines()[-1])["errors"][0]["code"] == ma, (ai, ly_do[:10])
    rc, _, err = _as(pg, "z1", DONG, "insert into public.mo_khoa_khan (pa_user_id, org_id, ly_do, het_luc) "
                                     "values ('%s', '%s', 'tu ghi thang vao bang', now() + interval '10 minutes');" % (U["z1"], ORG1))
    assert rc != 0 and "permission denied" in err


def test_K3_nhat_ky_va_minh_bach(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s select count(*) from public.audit_log where action = 'mo_khoa_khan' and org_id = '%s' "
                           "and after ->> 'ly_do' = 'Truong bao loi xep, can kiem tra'; rollback;" % (DONG, _mo(ORG1), ORG1))
    assert rc == 0 and out.strip().splitlines()[-1] == "1", err
    rc, out, err = _as(pg, "a1", DONG + _mo(ORG1), "select count(*) from public.mo_khoa_khan;")
    assert rc == 0 and out.strip().splitlines()[-1] == "1", err
    rc, out, err = _as(pg, "a2", DONG + _mo(ORG1), "select count(*) from public.mo_khoa_khan;")
    assert rc == 0 and out.strip().splitlines()[-1] == "0", err


def test_K1_pa_khong_tu_cap_vai_lien_ket_ma_moi(pg):  # noqa: F811
    for sql in ("insert into public.membership (org_id, user_id, role, status) values ('%s', '%s', 'school_admin', 'active');" % (ORG1, U["z1"]),
                "insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at) values ('%s', '%s', '%s', now());"
                % (U["z1"], U["s1"], ORG1),
                "insert into public.invite (org_id, role, code, created_by) values ('%s', 'club_staff', 'ZZZZZZZZZZ', '%s');" % (ORG1, U["z1"])):
        rc, _, err = _as(pg, "z1", DONG, sql)
        assert rc != 0 and "row-level security" in err, sql[:40]
    # Có mở khoá thì được (can thiệp có lý do, có nhật ký).
    rc, _, err = _as(pg, "z1", DONG + _mo(ORG1),
                     "insert into public.invite (org_id, role, code, created_by) values ('%s', 'club_staff', 'ZZZZZZZZZZ', '%s');" % (ORG1, U["z1"]))
    assert rc == 0, err


def test_K2_khong_noi_dai_khi_dang_mo(pg):  # noqa: F811
    rc, out, err = _as(pg, "z1", DONG + _mo(ORG1), "select public.mo_khoa_khan('%s', 'Mo them lan nua cho chac')::text;" % ORG1)
    assert rc == 0, err
    assert json.loads(out.strip().splitlines()[-1])["errors"][0]["code"] == "dang_mo_khoa"


def test_K1_ham_md2_lt2_cung_can_mo_khoa(pg):  # noqa: F811
    """nhap_danh_sach (bản 4 tham số của MD2) và các hàm / bảng xoá theo yêu cầu (LT2): PA chỉ dùng được khi đã mở khoá."""
    goi = ("select (public.nhap_danh_sach('%s', '[{\"email\": \"a@x.vn\"}]'::jsonb, true, false))::text;" % ORG1,
           "select public.ds_yeu_cau_xoa('%s')::text;" % ORG1)
    for sql in goi:
        rc, out, err = _as(pg, "z1", DONG, sql)
        assert rc == 0, err
        assert json.loads(out.strip().splitlines()[-1])["errors"][0]["code"] == "khong_du_quyen", sql
        rc, out, err = _as(pg, "z1", DONG + _mo(ORG1), sql)
        assert rc == 0, err
        assert json.loads(out.strip().splitlines()[-1])["ok"], (sql, out)
    # Không còn bản 3 tham số (anonymous gọi được) do khôi phục nhầm.
    rc, out, err = _as(pg, "z1", "", "select count(*) from pg_proc where proname = 'nhap_danh_sach';")
    assert rc == 0 and out.strip().splitlines()[-1] == "1", (out, err)
    for bang in ("yeu_cau_xoa", "ket_qua_an_danh"):
        rc, out, err = _as(pg, "z1", "", "select pg_get_expr(polqual, polrelid) from pg_policy where polname = '%s_select';" % bang)
        assert rc == 0 and "pa_mo_khoa" in out and "is_platform_admin" not in out, (bang, out)
