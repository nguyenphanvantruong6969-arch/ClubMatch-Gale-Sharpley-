"""C1-FIX1: vai chay migration luon vao duoc service_role; policy boc (select app.uid()).

Dung lai Postgres tam cua tests/test_w2_rls.py (stub Neon + moi migration, ca tep C1-FIX1).
"""

import glob
import os

from test_w2_rls import NEON, pg  # noqa: F401  (pg: fixture dung chung)

NEN = os.path.join(NEON, "migrations", "20261210110000_c1_nen_xac_thuc.sql")
FIX = glob.glob(os.path.join(NEON, "migrations", "*_c1_fix1_quyen_va_policy.sql"))[0]

THANH_VIEN = ("select coalesce(string_agg(m.set_option::text || '/' || m.inherit_option::text, ','), 'khong') "
              "from pg_auth_members m join pg_roles r on r.oid = m.roleid join pg_roles u on u.oid = m.member "
              "where r.rolname = 'service_role' and u.rolname = current_user;")


def _chay(pg, duong):  # noqa: F811
    rc, _, err = pg.psql(open(duong, encoding="utf-8").read(), migration=True)
    assert rc == 0, "%s: %s" % (os.path.basename(duong), err)


def _thanh_vien(pg):  # noqa: F811
    rc, out, err = pg.psql(THANH_VIEN, migration=True)
    assert rc == 0, err
    return out


def test_sau_moi_migration_vai_chay_migration_vao_duoc_service_role(pg):  # noqa: F811
    assert _thanh_vien(pg) == "true/false"


def test_service_role_co_san_thi_C1_bo_qua_cap_nhung_C1_FIX1_cap_lai(pg):  # noqa: F811
    rc, _, err = pg.psql("revoke service_role from current_user;", migration=True)
    assert rc == 0, err
    assert _thanh_vien(pg) == "khong"
    _chay(pg, NEN)  # loi cu: vai da co nen khoi "if not exists" bo qua lenh cap
    assert _thanh_vien(pg) == "khong"
    _chay(pg, FIX)
    assert _thanh_vien(pg) == "true/false"


def test_C1_FIX1_chay_lai_khong_doi_gi(pg):  # noqa: F811
    q = ("select string_agg(policyname || ':' || coalesce(qual, '') || ':' || coalesce(with_check, ''), '|' "
         "order by tablename, policyname) from pg_policies where schemaname = 'public';")
    _, truoc, _ = pg.psql(q, migration=True)
    _chay(pg, FIX)
    _chay(pg, FIX)
    _, sau, _ = pg.psql(q, migration=True)
    assert sau == truoc
    assert _thanh_vien(pg) == "true/false"


def test_moi_policy_goi_app_uid_qua_select(pg):  # noqa: F811
    rc, out, err = pg.psql(
        "select count(*) filter (where x like '%app.uid()%'), "
        "count(*) filter (where replace(x, '( SELECT app.uid() AS uid)', '') like '%app.uid()%') "
        "from (select coalesce(qual, '') || ' ' || coalesce(with_check, '') as x from pg_policies "
        "where schemaname = 'public') t;", migration=True)
    assert rc == 0, err
    co, tran = (int(v) for v in out.split("|"))
    assert co > 0, "khong policy nao goi app.uid(): kiem lai cach doc pg_policies"
    assert tran == 0, "%d policy con goi app.uid() truc tiep" % tran
