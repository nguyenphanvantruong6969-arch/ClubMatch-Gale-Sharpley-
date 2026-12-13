#!/usr/bin/env python3
"""Hook Stop (TL2): phiên định dừng khi việc trên nhánh `claude/…` còn dở thì nhắc làm cho xong.

Dở = còn tệp chưa commit (git status, đã trừ .gitignore) hoặc còn commit chưa đẩy lên remote nào.
Lý do: phiên hay dừng giữa chừng, việc nằm trên máy tạm của phiên, Truong phải nhắc "push đi" mới đi tiếp.
Nhắc tối đa một lần mỗi lần dừng (stop_hook_active). Nhánh khác `claude/…` (vd. Truong sửa tay): im.
Tắt: biến môi trường CLAUDE_HOOK_CHUA_XONG=0.
"""
import json
import os
import subprocess
import sys


def _git(goc: str, *lenh: str) -> str:
    return subprocess.run(
        ["git", *lenh], capture_output=True, text=True, check=True, cwd=goc
    ).stdout


def tinh_trang(goc: str) -> tuple[str, int, int]:
    """(nhánh, số tệp chưa commit, số commit chưa có trên remote nào)."""
    nhanh = _git(goc, "branch", "--show-current").strip()
    tep = [d for d in _git(goc, "status", "--porcelain").splitlines() if d.strip()]
    try:
        chua_day = int(_git(goc, "rev-list", "--count", "HEAD", "--not", "--remotes").strip() or 0)
    except (subprocess.CalledProcessError, ValueError):
        chua_day = 0
    return nhanh, len(tep), chua_day


def loi_nhan(nhanh: str, so_tep: int, chua_day: int) -> str:
    phan = []
    if so_tep:
        phan.append(f"{so_tep} uncommitted file(s)")
    if chua_day:
        phan.append(f"{chua_day} commit(s) not pushed")
    return (
        f"Branch {nhanh} is not finished: {', '.join(phan)}. Before ending the turn: run the related checks, "
        f"commit, `git push -u origin {nhanh}`, open or update the PR and subscribe to its activity "
        "(CLAUDE.md 'Done'). Delete scratch files you do not want committed. If you are stopping on purpose "
        "(blocked item, or a question only Truong can answer), say so in your report and end the turn."
    )


def main() -> int:
    if os.environ.get("CLAUDE_HOOK_CHUA_XONG") == "0":
        return 0
    try:
        du_lieu = json.load(sys.stdin)
    except ValueError:
        du_lieu = {}
    if du_lieu.get("stop_hook_active"):
        return 0
    goc = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()
    try:
        nhanh, so_tep, chua_day = tinh_trang(goc)
    except (OSError, subprocess.CalledProcessError):
        return 0
    if not nhanh.startswith("claude/") or not (so_tep or chua_day):
        return 0
    sys.stderr.write(loi_nhan(nhanh, so_tep, chua_day))
    return 2


if __name__ == "__main__":
    sys.exit(main())
