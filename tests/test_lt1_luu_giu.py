# -*- coding: utf-8 -*-
"""LT1 (web): migration 20261220100000_lt1_luu_giu.sql — dọn dữ liệu TẠM hết hạn theo bảng thời hạn.

D1  Mặc định chỉ đếm, không xoá gì.
D2  Chế độ xoá: chỉ xoá dòng quá hạn, giữ dòng còn hạn; ghi một dòng vào `lan_don_du_lieu`.
D3  Chế độ chỉ đọc (A6) đang bật: từ chối, không xoá gì.
D4  Người dùng đăng nhập không gọi được hàm, không đọc được nhật ký dọn; nhật ký dọn chỉ thêm.
D5  Xoá lời mời vẫn để lại vết trong audit_log, và vết không chứa mã mời.
Dữ liệu MÔ PHỎNG.
"""
import json

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

CU, MOI = "now() - interval '%d days'", "now()"

DUNG = """
set local session_replication_role = replica;
insert into public.lan_thu_that_bai (user_id, kind, window_start, fails) values
  ('{o1}', 'ma_moi', now() - interval '2 days', 3), ('{o1}', 'ma_phu_huynh', now(), 1);
insert into public.invite (org_id, role, code, max_uses, used, expires_at, created_at) values
  ('{O1}', 'student', 'CCCCCCCCCC', 1, 0, now() - interval '40 days', now() - interval '70 days'),
  ('{O1}', 'student', 'DDDDDDDDDD', 1, 1, null, now() - interval '40 days'),
  ('{O1}', 'student', 'EEEEEEEEEE', 1, 0, now() - interval '10 days', now() - interval '20 days');
insert into public.parent_link_code (org_id, student_user_id, ma, het_han) values
  ('{O1}', '{s1}', 'ABCDEFGH', now() - interval '31 days'), ('{O1}', '{s1}', 'HGFEDCBA', now() + interval '1 day');
insert into public.notification (user_id, org_id, kind, read_at, created_at) values
  ('{s1}', '{O1}', 'lt1_doc_cu', now(), now() - interval '200 days'),
  ('{s1}', '{O1}', 'lt1_chua_doc', null, now() - interval '200 days'),
  ('{s1}', '{O1}', 'lt1_rat_cu', null, now() - interval '400 days');
insert into public.email_quota (day, sent) values (current_date - 100, 3), (current_date - 10, 3);
insert into public.school_application (applicant_id, ten_truong, slug, tinh, chuc_vu, so_hoc_sinh, trang_thai, created_at)
  values ('{o1}', 'Truong cu', 'truong-cu', 'Ha Noi', 'Hieu truong', 100, 'huy', now() - interval '200 days'),
         ('{o1}', 'Truong moi', 'truong-moi', 'Ha Noi', 'Hieu truong', 100, 'huy', now() - interval '10 days');
set local session_replication_role = origin;
""".format(o1=U["o1"], s1=U["s1"], O1=ORG1)

DEM = """
select json_build_object(
  'thu', (select count(*) from public.lan_thu_that_bai where user_id = '{o1}'),
  'moi', (select count(*) from public.invite where code in ('CCCCCCCCCC', 'DDDDDDDDDD', 'EEEEEEEEEE')),
  'ph', (select count(*) from public.parent_link_code where ma in ('ABCDEFGH', 'HGFEDCBA')),
  'tb', (select count(*) from public.notification where kind like 'lt1_%'),
  'quota', (select count(*) from public.email_quota where day < current_date),
  'don', (select count(*) from public.school_application where slug like 'truong-%'),
  'nhat_ky', (select count(*) from public.lan_don_du_lieu))::text;
""".format(o1=U["o1"])


def _chay(pg, chi_dem, truoc=""):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s set local role service_role; select public.don_du_lieu_het_han(%s)::text; "
                           "reset role; %s rollback;" % (DUNG, truoc, "true" if chi_dem else "false", DEM))
    assert rc == 0, err
    dong = out.strip().splitlines()
    return json.loads(dong[-2]), json.loads(dong[-1])


def test_D1_mac_dinh_chi_dem(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role service_role; select public.don_du_lieu_het_han()::text; reset role; %s rollback;"
                           % (DUNG, DEM))
    assert rc == 0, err
    kq, con = (json.loads(x) for x in out.strip().splitlines()[-2:])
    assert kq["ok"] and kq["data"]["chi_dem"] is True
    so = kq["data"]["so_dong"]
    assert so["lan_thu_that_bai"] >= 1 and so["invite"] >= 2 and so["parent_link_code"] == 1
    assert so["notification"] >= 2 and so["email_quota"] >= 1 and so["school_application"] == 1
    assert con == {"thu": 2, "moi": 3, "ph": 2, "tb": 3, "quota": 2, "don": 2, "nhat_ky": 0}


def test_D2_xoa_dung_dong_qua_han(pg):  # noqa: F811
    kq, con = _chay(pg, chi_dem=False)
    assert kq["ok"] and kq["data"]["chi_dem"] is False
    # còn: 1 khối đếm mới, 1 lời mời còn trong hạn 30 ngày, 1 mã phụ huynh còn hạn, 1 thông báo chưa đọc 200 ngày,
    # 1 hạn mức 10 ngày, 1 đơn 10 ngày
    assert con == {"thu": 1, "moi": 1, "ph": 1, "tb": 1, "quota": 1, "don": 1, "nhat_ky": 1}


def test_D3_che_do_chi_doc_thi_khong_xoa(pg):  # noqa: F811
    bat = "update public.app_setting set read_only = true, read_only_reason = 'bao tri', read_only_since = now();"
    kq, con = _chay(pg, chi_dem=False, truoc=bat)
    assert not kq["ok"] and kq["errors"][0]["code"] == "chi_doc_dang_bat"
    assert con["thu"] == 2 and con["moi"] == 3 and con["nhat_ky"] == 0


def test_D4_nguoi_dung_khong_goi_duoc_va_nhat_ky_chi_them(pg):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", "select public.don_du_lieu_het_han(false);")
    assert rc != 0 and "permission denied" in err
    rc, out, err = _as(pg, "a1", "insert into public.lan_don_du_lieu (so_dong) values ('{}');",
                       "select count(*) from public.lan_don_du_lieu;")
    assert rc == 0 and out.strip() == "0", err
    rc, out, err = _as(pg, "z1", "insert into public.lan_don_du_lieu (so_dong) values ('{}');",
                       "select count(*) from public.lan_don_du_lieu;")
    assert rc == 0 and out.strip() == "1", err
    rc, _, err = pg.psql("begin; insert into public.lan_don_du_lieu (so_dong) values ('{}'); "
                         "update public.lan_don_du_lieu set so_dong = '{\"x\": 1}'; rollback;")
    assert rc != 0 and "append-only" in err


def test_D5_xoa_loi_moi_de_lai_vet_khong_lo_ma(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role service_role; select public.don_du_lieu_het_han(false); reset role; "
                           "select count(*) from public.audit_log where entity = 'invite' and after is null "
                           "and before ? 'code' = false and at > now() - interval '1 minute'; rollback;" % DUNG)
    assert rc == 0, err
    assert int(out.strip().splitlines()[-1]) >= 2
