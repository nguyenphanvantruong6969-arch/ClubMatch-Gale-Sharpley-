"""AV1 lô D: tài liệu bảo mật mức 1 khớp với CI và cấu hình đang chạy."""

import json
import os

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _doc(*p):
    with open(os.path.join(GOC, *p), encoding="utf-8") as f:
        return f.read()


def test_ci_quet_thu_vien_dung_nhu_tai_lieu():
    ci = _doc(".github", "workflows", "web.yml")
    tl = _doc("docs", "bao_mat", "THU_VIEN.md")
    for lenh in ("npm audit --audit-level=high", "pip-audit -r"):
        assert lenh in ci and lenh in tl, lenh


def test_ham_python_chi_lay_tep_trong_web():
    """13.4.1: includeFiles không được trỏ ra ngoài web/ (thư mục .git nằm ở gốc kho)."""
    ham = json.loads(_doc("web", "vercel.json"))["functions"]
    for ten, c in ham.items():
        mau = c.get("includeFiles", "")
        assert not mau.startswith(("/", "..")) and ".." not in mau and ".git" not in mau, ten
