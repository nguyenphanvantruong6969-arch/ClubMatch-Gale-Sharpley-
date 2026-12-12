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
    assert _chay(env, "psql", "-X", "-q", "-d", db, "-c", "alter table public.profile disable trigger user; delete from public.profile").returncode == 0
    assert sao_luu_kiem.main(["--nguon", pg.db, "--dich", db]) == 0
    assert "::warning::So dong lech o public.profile" in capsys.readouterr().out


def test_workflow_ma_hoa_truoc_khi_tai_len():
    s = open(WORKFLOW, encoding="utf-8").read()
    assert "--symmetric --cipher-algo AES256" in s
    assert "shred -u csdl.dump" in s
    tai_len = s[s.index("actions/upload-artifact"):]
    assert "csdl.dump.gpg" in tai_len
    assert "csdl.dump\n" not in tai_len.replace("csdl.dump.gpg", "")
    assert s.index("shred -u csdl.dump") < s.index("actions/upload-artifact")
    assert "secrets.NEON_BACKUP_DATABASE_URL" in s and "secrets.BACKUP_PASSPHRASE" in s
    assert "pull_request" not in s  # secret khong bao gio chay tren PR
