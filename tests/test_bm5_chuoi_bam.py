# -*- coding: utf-8 -*-
"""BM5: chuỗi băm của audit_log (mỗi dòng mới giữ băm dòng liền trước cùng trường) và hàm kiểm chuỗi.

C1  Dòng mới nối chuỗi theo trường: chuoi_so liền nhau, bam_truoc = bam dòng trước; kiem_chuoi hợp lệ.
C2  Người ghi không tự đặt chuoi_so / bam_truoc / bam (trigger ghi đè).
C3  Sửa nội dung một dòng, xoá một dòng giữa chuỗi, hay sửa rồi tính lại băm của chính dòng đó: kiem_chuoi chỉ đúng chỗ đứt.
C4  Dòng cũ (không có chuỗi) giữ nguyên, đếm riêng; chuỗi vẫn hợp lệ.
C5  Công thức băm tính lại được bằng Python từ các cột (để kiểm độc lập ngoài Postgres).
C6  kiem_chuoi_audit: chỉ quản trị của trường đó; người chưa đăng nhập không gọi được.
C7  Hai giao dịch ghi cùng lúc cho cùng một trường: chuỗi vẫn liền, không trùng số.
Fixture W2 + W3. Các thử sửa dòng tắt trigger chỉ-thêm trong giao dịch bị huỷ (mô phỏng kẻ có quyền chủ CSDL). Dữ liệu MÔ PHỎNG.
"""
import hashlib
import json
import subprocess
import time

import pytest

from test_w2_rls import ORG1, ORG2, _as, pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

THEM = ("insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after) values "
        "('%s', null, 'bm5_thu', 'term', null, null, jsonb_build_object('n', %d));")
KIEM = "select app.kiem_chuoi('%s')::text;"
TAT = "alter table public.audit_log disable trigger audit_log_no_update;"


def _chu(pg, sql):  # noqa: F811
    rc, out, err = pg.psql("begin; %s rollback;" % sql)
    assert rc == 0, err
    return out.splitlines()


def _them(org, n):
    return "".join(THEM % (org, i) for i in range(n))


def _cuoi(org):
    return "(select max(chuoi_so) from public.audit_log where org_id = '%s')" % org


def test_C1_noi_chuoi_theo_truong(pg):  # noqa: F811
    out = _chu(pg, _them(ORG1, 3) + _them(ORG2, 2) + KIEM % ORG1 + KIEM % ORG2
               + "select count(*) from public.audit_log a join public.audit_log b on b.org_id = a.org_id "
                 "and b.chuoi_so = a.chuoi_so + 1 where a.org_id = '%s' and b.bam_truoc = a.bam;" % ORG1
               + "select count(*) from public.audit_log where org_id = '%s' and chuoi_so is not null;" % ORG1)
    k1, k2 = json.loads(out[0]), json.loads(out[1])
    assert k1["hop_le"] and k2["hop_le"] and k1["dut"] is None
    assert k1["so_dong"] == int(out[3]) and int(out[2]) == k1["so_dong"] - 1
    assert k1["dong_cuoi"]["chuoi_so"] == k1["so_dong"] and len(k1["dong_cuoi"]["bam"]) == 64


def test_C2_khong_tu_dat_cot_chuoi(pg):  # noqa: F811
    out = _chu(pg, "insert into public.audit_log (org_id, action, entity, chuoi_so, bam_truoc, bam) values "
               "('%s', 'gia', 'term', 999999, '%s', '%s');" % (ORG1, "f" * 64, "e" * 64)
               + "select chuoi_so = %s, bam <> '%s', bam_truoc <> '%s' from public.audit_log where action = 'gia';"
               % (_cuoi(ORG1), "e" * 64, "f" * 64) + KIEM % ORG1)
    assert out[0] == "t|t|t" and json.loads(out[1])["hop_le"]


@pytest.mark.parametrize("sua,ly_do,lech", [
    ("update public.audit_log set after = '{\"n\": 99}' where org_id = '%(o)s' and chuoi_so = %(c)s - 2;", "sai_noi_dung", 2),
    ("delete from public.audit_log where org_id = '%(o)s' and chuoi_so = %(c)s - 2;", "thieu_dong", 2),
    ("update public.audit_log set after = '{\"n\": 99}', bam = app.audit_bam(chuoi_so, bam_truoc, id, org_id, actor_id, action, "
     "entity, entity_id, before, '{\"n\": 99}'::jsonb, at) where org_id = '%(o)s' and chuoi_so = %(c)s - 2;", "sai_bam_truoc", 1),
])
def test_C3_phat_hien_sua_xoa(pg, sua, ly_do, lech):  # noqa: F811
    out = _chu(pg, _them(ORG1, 4) + "select %s;" % _cuoi(ORG1) + TAT + sua % {"o": ORG1, "c": _cuoi(ORG1)} + KIEM % ORG1)
    cuoi, k = int(out[0]), json.loads(out[1])
    assert not k["hop_le"] and k["dut"]["ly_do"] == ly_do
    assert k["dut"]["chuoi_so"] == cuoi - lech
    # trường khác không bị ảnh hưởng
    assert json.loads(_chu(pg, KIEM % ORG2)[0])["hop_le"]


def test_C4_dong_cu_giu_nguyen(pg):  # noqa: F811
    out = _chu(pg, "alter table public.audit_log disable trigger zz_audit_log_noi_chuoi;" + THEM % (ORG1, 1)
               + "alter table public.audit_log enable trigger zz_audit_log_noi_chuoi;" + _them(ORG1, 1)
               + "select count(*) from public.audit_log where org_id = '%s' and chuoi_so is null;" % ORG1 + KIEM % ORG1)
    k = json.loads(out[1])
    assert k["hop_le"] and k["dong_cu_chua_noi"] == int(out[0]) >= 1


def _truong(x):
    return "-" if x is None else "%d:%s" % (len(x), x)


def test_C5_tinh_lai_bang_python(pg):  # noqa: F811
    out = _chu(pg, _them(ORG1, 2) + "select json_build_array(chuoi_so::text, bam_truoc, id::text, org_id::text, actor_id::text, "
               "action, entity, entity_id::text, before::text, after::text, "
               "to_char(at at time zone 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"'), bam)::text from public.audit_log "
               "where org_id = '%s' and chuoi_so is not null order by chuoi_so desc limit 2;" % ORG1)
    for dong in out:
        cot = json.loads(dong)
        assert hashlib.sha256("|".join(_truong(x) for x in cot[:11]).encode("utf-8")).hexdigest() == cot[11]


@pytest.mark.parametrize("vai,org,ma", [("a1", ORG1, None), ("a2", ORG2, None), ("a2", ORG1, "khong_du_quyen"),
                                        ("s1", ORG1, "khong_du_quyen"), ("c1", ORG1, "khong_du_quyen"),
                                        ("x1", ORG1, "khong_du_quyen")])
def test_C6_quyen_kiem_chuoi(pg, vai, org, ma):  # noqa: F811
    rc, out, err = _as(pg, vai, "", "select public.kiem_chuoi_audit('%s')::text;" % org)
    assert rc == 0, err
    kq = json.loads(out.splitlines()[-1])
    if ma is None:
        assert kq["ok"] and kq["data"]["hop_le"]
    else:
        assert kq["errors"][0]["code"] == ma


@pytest.mark.parametrize("ham", ["public.kiem_chuoi_audit('%s')" % ORG1, "app.kiem_chuoi('%s')" % ORG1])
def test_C6_an_danh_khong_goi_duoc(pg, ham):  # noqa: F811
    rc, _, err = pg.psql("begin; set local role anonymous; select %s; rollback;" % ham)
    assert rc != 0 and "permission denied" in err


def test_C7_ghi_dong_thoi(pg):  # noqa: F811
    lenh = ["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", pg.db, "-c"]
    a = subprocess.Popen(lenh + ["begin; %s select pg_sleep(1); commit;" % (THEM % (ORG2, 100))], env=pg.env,
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    time.sleep(0.3)
    b = subprocess.Popen(lenh + ["begin; %s commit;" % (THEM % (ORG2, 101))], env=pg.env,
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert a.wait(30) == 0 and b.wait(30) == 0, (a.stderr.read(), b.stderr.read())
    k = json.loads(_chu(pg, KIEM % ORG2)[0])
    assert k["hop_le"], k
    sau = _chu(pg, "select array_agg((after ->> 'n') order by chuoi_so)::text from public.audit_log "
               "where org_id = '%s' and action = 'bm5_thu';" % ORG2)
    assert sau == ["{100,101}"], "dòng của giao dịch chờ khoá phải nối SAU dòng của giao dịch giữ khoá"
