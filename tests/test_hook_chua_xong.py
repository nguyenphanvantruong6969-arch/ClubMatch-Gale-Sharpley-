"""Hook Stop nhắc việc còn dở trên nhánh claude/… (.claude/hooks/chua_xong_khi_dung.py), TL2."""
import json
import os
import subprocess
import sys
from pathlib import Path

HOOK = Path(__file__).resolve().parent.parent / ".claude" / "hooks" / "chua_xong_khi_dung.py"


def _git(cwd, *lenh):
    subprocess.run(["git", *lenh], cwd=cwd, check=True, capture_output=True)


def _kho(tmp_path, nhanh="claude/x"):
    kho = tmp_path / "kho"
    kho.mkdir()
    _git(kho, "init", "-q", "-b", nhanh)
    _git(kho, "config", "user.email", "t@example.invalid")
    _git(kho, "config", "user.name", "t")
    (kho / ".gitignore").write_text(".venv/\n", encoding="utf-8")
    (kho / "a.txt").write_text("a", encoding="utf-8")
    _git(kho, "add", ".")
    _git(kho, "commit", "-q", "-m", "a")
    # Remote trần, đã đẩy: sạch, không còn commit chưa đẩy.
    tran = tmp_path / "tran.git"
    _git(tmp_path, "init", "-q", "--bare", str(tran))
    _git(kho, "remote", "add", "origin", str(tran))
    _git(kho, "push", "-q", "-u", "origin", nhanh)
    return kho


def _chay(kho, du_lieu=None, tat=False):
    env = {k: v for k, v in os.environ.items() if k != "CLAUDE_HOOK_CHUA_XONG"}
    env["CLAUDE_PROJECT_DIR"] = str(kho)
    if tat:
        env["CLAUDE_HOOK_CHUA_XONG"] = "0"
    r = subprocess.run(
        [sys.executable, str(HOOK)], input=json.dumps(du_lieu or {}),
        capture_output=True, text=True, env=env, cwd=kho,
    )
    return r.returncode, r.stderr


def test_sach_va_da_day_thi_im(tmp_path):
    kho = _kho(tmp_path)
    (kho / ".venv").mkdir()
    (kho / ".venv" / "x").write_text("bo qua", encoding="utf-8")
    assert _chay(kho) == (0, "")


def test_tep_chua_commit_thi_nhac(tmp_path):
    kho = _kho(tmp_path)
    (kho / "b.txt").write_text("b", encoding="utf-8")
    ma, loi = _chay(kho)
    assert ma == 2 and "1 uncommitted file(s)" in loi and "git push -u origin claude/x" in loi


def test_commit_chua_day_thi_nhac(tmp_path):
    kho = _kho(tmp_path)
    (kho / "a.txt").write_text("a2", encoding="utf-8")
    _git(kho, "commit", "-q", "-am", "a2")
    ma, loi = _chay(kho)
    assert ma == 2 and "1 commit(s) not pushed" in loi


def test_nhanh_khong_phai_claude_thi_im(tmp_path):
    kho = _kho(tmp_path, nhanh="main")
    (kho / "b.txt").write_text("b", encoding="utf-8")
    assert _chay(kho)[0] == 0


def test_chi_nhac_mot_lan_va_tat_duoc(tmp_path):
    kho = _kho(tmp_path)
    (kho / "b.txt").write_text("b", encoding="utf-8")
    assert _chay(kho, {"stop_hook_active": True})[0] == 0
    assert _chay(kho, tat=True)[0] == 0


def test_ngoai_kho_git_thi_im(tmp_path):
    assert _chay(tmp_path)[0] == 0
