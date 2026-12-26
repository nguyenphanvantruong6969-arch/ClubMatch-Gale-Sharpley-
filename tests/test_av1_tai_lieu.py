"""AV1 lô D: tài liệu bảo mật mức 1 khớp với CI và cấu hình đang chạy."""

import json
import os
import re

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


def test_moi_bi_mat_trong_ma_co_trong_danh_muc():
    """13.1.4: thêm một biến môi trường bí mật thì phải ghi vào KHOA_VA_MAT_MA.md."""
    bi_mat = re.compile(r"(?:process\.)?env\.([A-Z0-9_]*(?:SECRET|KEY|TOKEN|PEPPER|PASSPHRASE|DATABASE_URL)[A-Z0-9_]*)"
                        r"|secrets\.([A-Z0-9_]+)")
    ten = set()
    for goc in (os.path.join("web", "src"), os.path.join("web", "api"), os.path.join(".github", "workflows")):
        for thu_muc, _, tep in os.walk(os.path.join(GOC, goc)):
            for t in tep:
                if t.endswith((".ts", ".tsx", ".py", ".yml")):
                    ten.update(a or b for a, b in bi_mat.findall(_doc(thu_muc, t)))
    tl = _doc("docs", "bao_mat", "KHOA_VA_MAT_MA.md")
    thieu = sorted(t for t in ten if not t.startswith(("NEXT_PUBLIC_", "VERCEL_")) and not t.endswith("_PHIEN_BAN")
                   and t not in tl)
    assert thieu == []
