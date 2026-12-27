"""AV1 lô D: tài liệu bảo mật mức 1 khớp với CI và cấu hình đang chạy."""

import importlib.util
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


MAT_MA = re.compile(r"createHash|createHmac|scrypt\(|pbkdf2|subtle\.|randomBytes|randomUUID|getRandomValues|timingSafeEqual"
                    r"|createCipher|createSign|generateKeyPair|from hashlib import|from secrets import|setVapidDetails|hashlib\.|secrets\.(?:token_|choice|rand|compare)|hmac\.compare|hmac\.new")


def test_moi_cho_dung_mat_ma_co_trong_kiem_ke():
    """11.1.3: mã web, động cơ đóng gói và migration."""
    tl = _doc("docs", "bao_mat", "KHOA_VA_MAT_MA.md")
    thieu = []
    for goc in (os.path.join("web", "src"), os.path.join("web", "api")):
        for thu_muc, con, tep in os.walk(os.path.join(GOC, goc)):
            con[:] = [c for c in con if c not in ("_dong_co", "__pycache__")]
            for t in tep:
                d = os.path.relpath(os.path.join(thu_muc, t), GOC).replace(os.sep, "/")
                if t.endswith((".ts", ".tsx", ".py")) and MAT_MA.search(_doc(d)) and d not in tl:
                    thieu.append(d)
    spec = importlib.util.spec_from_file_location("dong_goi", os.path.join(GOC, "web", "scripts", "dong_goi_dong_co.py"))
    dong_goi = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(dong_goi)
    thieu += [m for m in dong_goi.tim_module() if MAT_MA.search(_doc(m + ".py")) and "`%s`" % m not in tl]
    ham = set()
    for t in os.listdir(os.path.join(GOC, "web", "neon", "migrations")):
        ham.update(re.findall(r"\b(sha\w*|md5|hmac|pgp_\w+|digest|gen_random_\w+|crypt|encrypt)\(", _doc("web", "neon", "migrations", t)))
    thieu += sorted(h for h in ham if "`%s`" % h not in tl)
    assert thieu == []


def test_bang_doi_chieu_du_muc():
    tl = _doc("docs", "bao_mat", "DOI_CHIEU_SSDF_ISO.md")
    ssdf = ["PO.1", "PO.2", "PO.3", "PO.4", "PO.5", "PS.1", "PS.2", "PS.3", "PW.1", "PW.2", "PW.4", "PW.5", "PW.6", "PW.7",
            "PW.8", "PW.9", "RV.1", "RV.2", "RV.3"]
    iso = ["A.8.%d" % i for i in range(1, 35)]
    assert [m for m in ssdf + iso if "| %s |" % m not in tl] == []


def test_khong_cho_nao_tat_kiem_chung_chi():
    """12.3.2: client TLS của web và CI giữ kiểm chứng chỉ."""
    xau = re.compile(r"rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|verify\s*=\s*False|CERT_NONE|_create_unverified"
                     r"|sslmode=(?:disable|allow|prefer)|\bcurl\b[^\n|]*\s(?:-k|--insecure)\b")
    thay = []
    for goc in (os.path.join("web", "src"), os.path.join("web", "api"), os.path.join("web", "scripts"), ".github"):
        for thu_muc, con, tep in os.walk(os.path.join(GOC, goc)):
            con[:] = [c for c in con if c not in ("_dong_co", "__pycache__", "node_modules")]
            thay += [t for t in tep if t.endswith((".ts", ".tsx", ".mjs", ".py", ".yml")) and xau.search(_doc(thu_muc, t))]
    assert thay == []
