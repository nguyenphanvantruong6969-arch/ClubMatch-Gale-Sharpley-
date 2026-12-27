# -*- coding: utf-8 -*-
"""A6: kiem ban sao luu. Dump CSDL thu (du migration + fixture W2), khoi phuc vao CSDL moi, so sanh bang va so dong
bang .github/sao_luu_kiem.py; xoa mot bang o ban khoi phuc thi script phai truot. Workflow sao-luu.yml khong luu ban
chua ma hoa."""
import os
import subprocess
import sys
import uuid

import pytest
from test_w2_rls import pg  # noqa: F401

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(GOC, ".github"))
import sao_luu_kiem  # noqa: E402

WORKFLOW = os.path.join(GOC, ".github", "workflows", "sao-luu.yml")
DIEN_TAP = os.path.join(GOC, ".github", "workflows", "dien-tap-khoi-phuc.yml")


def _chay(env, *args, **kw):
    return subprocess.run(list(args), capture_output=True, text=True, env=env, **kw)


@pytest.fixture()
def khoi_phuc(pg, tmp_path):  # noqa: F811
    env = dict(pg.env)
    db = "kp_" + uuid.uuid4().hex[:8]
    dump = str(tmp_path / "csdl.dump")
    r = _chay(env, "pg_dump", "--format=custom", "--no-owner", "--file", dump, pg.db)
    assert r.returncode == 0, r.stderr
    assert _chay(env, "psql", "-X", "-q", "-d", "postgres", "-c", "create database %s" % db).returncode == 0
    try:
        r = _chay(env, "pg_restore", "--no-owner", "--no-privileges", "--dbname", db, dump)
        yield env, db, r
    finally:
        _chay(env, "psql", "-X", "-q", "-d", "postgres", "-c", "drop database if exists %s" % db)


def test_khoi_phuc_du_bang_va_dong(pg, khoi_phuc, monkeypatch):  # noqa: F811
    env, db, r = khoi_phuc
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    kq = sao_luu_kiem.so_sanh(pg.db, db, "public,neon_auth")
    assert kq["thieu"] == [] and kq["lech"] == []
    assert "public.app_setting" in kq["bang"] and "public.profile" in kq["bang"]
    assert kq["tong_dong"] > 0
    assert sao_luu_kiem.main(["--nguon", pg.db, "--dich", db]) == 0


def test_thieu_bang_thi_truot(pg, khoi_phuc, monkeypatch, capsys):  # noqa: F811
    env, db, _ = khoi_phuc
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("GITHUB_STEP_SUMMARY", raising=False)
    assert _chay(env, "psql", "-X", "-q", "-d", db, "-c", "drop table public.medal cascade").returncode == 0
    assert sao_luu_kiem.main(["--nguon", pg.db, "--dich", db]) == 1
    assert "public.medal" in capsys.readouterr().out


def test_lech_so_dong_chi_canh_bao(pg, khoi_phuc, monkeypatch, capsys):  # noqa: F811
    env, db, _ = khoi_phuc
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("GITHUB_STEP_SUMMARY", raising=False)
    assert _chay(env, "psql", "-X", "-q", "-d", db, "-c", "alter table public.profile disable trigger user; "
                 "delete from public.profile where user_id = (select user_id from public.profile limit 1)").returncode == 0
    assert sao_luu_kiem.main(["--nguon", pg.db, "--dich", db]) == 0
    assert "::warning::So dong lech o public.profile" in capsys.readouterr().out


def test_bang_khoi_phuc_trong_tron_trong_khi_nguon_co_du_lieu_thi_truot(pg, khoi_phuc, monkeypatch, capsys):  # noqa: F811
    """B-S9: tat ca dong cua mot bang mat o ban khoi phuc la khoi phuc hong, khong chi la canh bao."""
    env, db, _ = khoi_phuc
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("GITHUB_STEP_SUMMARY", raising=False)
    assert _chay(env, "psql", "-X", "-q", "-d", db, "-c", "alter table public.profile disable trigger user; delete from public.profile").returncode == 0
    assert sao_luu_kiem.so_sanh(pg.db, db, "public,neon_auth")["rong"] == ["public.profile"]
    assert sao_luu_kiem.main(["--nguon", pg.db, "--dich", db]) == 1
    assert "0 dong" in capsys.readouterr().out


def test_url_sang_pg_va_chay_qua_bien_moi_truong(pg, khoi_phuc, monkeypatch, capsys):  # noqa: F811
    d = sao_luu_kiem.url_sang_pg("postgresql://u%40x:p%2Fw%3Aord@ep-1.neon.tech:5433/neondb?sslmode=require&channel_binding=require")
    assert d == {"PGHOST": "ep-1.neon.tech", "PGDATABASE": "neondb", "PGPORT": "5433", "PGUSER": "u@x", "PGPASSWORD": "p/w:ord",
                 "PGSSLMODE": "require", "PGCHANNELBINDING": "require"}
    with pytest.raises(ValueError):
        sao_luu_kiem.url_sang_pg("mysql://x/y")
    # lenh con nhan PG* qua moi truong; ban than script khong in mat khau ra dau ca
    monkeypatch.setenv("NGUON_T", "postgresql://u:q%20w%3B%24x@h/d")
    thu = "import os, sys; sys.exit(0 if os.environ['PGPASSWORD'] == 'q w;$x' and os.environ['PGHOST'] == 'h' else 3)"
    assert sao_luu_kiem.main(["--voi-pg", "NGUON_T", "--", sys.executable, "-c", thu]) == 0
    assert sao_luu_kiem.main(["--voi-pg", "NGUON_T", "--", sys.executable, "-c", "raise SystemExit(5)"]) == 5
    ra = capsys.readouterr()
    assert "q w;$x" not in ra.out + ra.err
    # chay that voi dict PG* (khong co mat khau tren dong lenh): ban khoi phuc nguyen ven -> khong co bang trong tron
    env, db, _ = khoi_phuc
    base = {k: env[k] for k in ("PGHOST", "PGPORT", "PGUSER") if k in env}
    kq = sao_luu_kiem.so_sanh(dict(base, PGDATABASE=pg.db), dict(base, PGDATABASE=db), "public,neon_auth")
    assert kq["thieu"] == [] and kq["rong"] == [] and kq["tong_dong"] > 0


def test_workflow_khong_dua_chuoi_ket_noi_len_dong_lenh_va_tro_dung_tai_lieu():
    s = open(WORKFLOW, encoding="utf-8").read()
    for dong in s.splitlines():
        if dong.lstrip().startswith("#"):
            continue
        assert 'pg_dump "$' not in dong and '--dbname="$' not in dong, dong
        assert '--nguon "$' not in dong and '--dich "$' not in dong, dong
    assert "--voi-pg NGUON -- pg_dump" in s and "--nguon-env NGUON --dich-env DICH" in s
    # B7: tieu de chi toi tai lieu co that
    import re
    m = re.search(r"(docs/[A-Za-z_/]+\.md)", s)
    assert m and os.path.exists(os.path.join(GOC, m.group(1))), m and m.group(1)
    assert m.group(1) == "docs/huong_dan/SAO_LUU_KHOI_PHUC.md"


def test_tai_lieu_khoi_phuc_buoc_6_nguon_la_nhanh_cu_dich_la_nhanh_moi():
    s = open(os.path.join(GOC, "docs", "huong_dan", "SAO_LUU_KHOI_PHUC.md"), encoding="utf-8").read()
    b6 = [x for x in s.splitlines() if x.startswith("6.")][0]
    assert "--nguon" in b6 and "CŨ" in b6 and "--dich" in b6 and "MỚI" in b6
    assert '--nguon "<nhanh moi>" --dich "<nhanh moi>"' not in s


@pytest.mark.parametrize("duong, ten_db", [(WORKFLOW, "khoi_phuc"), (DIEN_TAP, "dien_tap")])
def test_lenh_khoi_phuc_trong_workflow_ghi_that_vao_csdl(pg, tmp_path, monkeypatch, duong, ten_db):  # noqa: F811
    """GL2: chay DUNG dong pg_restore trong workflow. Lan chay that 2026-12-26 hong vi pg_restore khong doc PGDATABASE."""
    dong = [x.strip() for x in open(duong, encoding="utf-8") if "pg_restore --no-owner" in x]
    assert len(dong) == 1, dong
    for k, v in pg.env.items():
        monkeypatch.setenv(k, v)
    db = "wf_" + uuid.uuid4().hex[:8]
    r = _chay(pg.env, "pg_dump", "--format=custom", "--no-owner", "--file", str(tmp_path / "csdl.dump"), pg.db)
    assert r.returncode == 0, r.stderr
    assert _chay(pg.env, "psql", "-X", "-q", "-d", "postgres", "-c", "create database %s" % db).returncode == 0
    try:
        lenh = dong[0].replace("--dbname=" + ten_db, "--dbname=" + db).replace("PGDATABASE=" + ten_db, "PGDATABASE=" + db)
        _chay(pg.env, "bash", "-c", lenh, cwd=str(tmp_path))
        nhat_ky = (tmp_path / "khoi_phuc.log").read_text(encoding="utf-8")
        assert "must be specified" not in nhat_ky, nhat_ky
        kq = sao_luu_kiem.so_sanh(pg.db, db, "public,neon_auth")
        assert kq["bang"] and kq["thieu"] == [] and kq["rong"] == []
    finally:
        _chay(pg.env, "psql", "-X", "-q", "-d", "postgres", "-c", "drop database if exists %s" % db)


def test_kiem_chung_chi_dat_verify_full_va_mac_dinh_giu_nguyen():
    """AV1 (ASVS 12.3.2)."""
    url = "postgresql://u:p@ep-1.neon.tech/neondb?sslmode=require"
    cu = sao_luu_kiem.url_sang_pg(url)
    assert cu["PGSSLMODE"] == "require" and "PGSSLROOTCERT" not in cu
    moi = sao_luu_kiem.kiem_chung_chi(cu)
    assert (moi["PGSSLMODE"], moi["PGSSLROOTCERT"]) == ("verify-full", "system")
    yml = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".github", "workflows", "sao-luu.yml"),
               encoding="utf-8").read()
    assert yml.count("--kiem-chung-chi") == 2
