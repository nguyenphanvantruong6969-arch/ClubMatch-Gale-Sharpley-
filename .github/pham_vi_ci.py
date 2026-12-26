"""CI2, CI4: chọn job CI cần chạy theo tệp đã đổi (web hay kiosk).

    python .github/pham_vi_ci.py <tên sự kiện> <commit cơ sở>   -> các dòng cho $GITHUB_OUTPUT
    python .github/pham_vi_ci.py --lien-quan                    -> in các tệp test đọc web, tài liệu, cấu hình CI
    python .github/pham_vi_ci.py --csdl <1|2>                   -> in các tệp test CSDL của phần đó

Kết quả (JSON là ma trận job; [] = không chạy):
- phan:       phần Windows. 9 phần, hoặc ["doi"] = một job chạy đúng tệp test đã đổi (tep_doi), hoặc [].
- linux:      day_du = 6 phần Linux và độ phủ; lien_quan = một job chạy test liên quan và test đã đổi.
- csdl:       2 phần test CSDL (1 = các tệp quét nặng, 2 = còn lại), hoặc ["doi"] = một job chạy tep_csdl, hoặc [].
- trinh_duyet: 3 phần kiểm bằng trình duyệt, hoặc [].

Mọi danh sách bỏ bớt đều là danh sách CHO PHÉP: tệp lạ, không tính được, chạy tay và lượt hằng đêm luôn chạy đủ.
"""
import glob
import json
import os
import re
import subprocess
import sys

DAY_DU = list(range(1, 10))
CSDL = [1, 2]
# Vài test, mỗi test rất lâu (đo 26/12/2026: 47 % tổng thời gian): chạy riêng, rải theo TEST (chay_rai.py).
CSDL_NANG = {"tests/test_bm2_quet_definer.py", "tests/test_gl3_cung_truong.py"}
TRINH_DUYET = [1, 2, 3]
TEP_TEST = re.compile(r"tests/test_[A-Za-z0-9_]+\.py")
TAI_LIEU = r"docs/.+|[^/]+\.md"

# Không đụng phần mềm kiosk.
NGOAI_KIOSK = re.compile(r"(web/|scripts/neon/).+|\.github/workflows/web\.yml|" + TAI_LIEU)
# Không đụng lược đồ CSDL hay mã Python của web.
NGOAI_CSDL = re.compile(r"web/(src|messages|public|tests|scripts)/.+|web/[^/]+\.(json|ts|mjs)|" + TAI_LIEU)
# Không đổi gì trên trang web chạy thật.
NGOAI_TRANG = re.compile(r"web/(neon|tests)/.+|scripts/neon/.+|" + TAI_LIEU)

# Test đọc tệp ngoài mã kiosk: đường dẫn web, docs, .github, .md, hoặc quét cả cây thư mục.
DOC_NGOAI = re.compile(r"""["'/](web|docs)["'/]|\.md\b["']|["'/]\.github["'/]|scripts/neon|["']neon["']"""
                       r"""|ls-files|os\.walk|rglob""")
DOC_WEB_SRC = re.compile(r"""["']web["'], *["'](src|messages)["']|["'/]web/(src|messages)|["']web["'] */ *["'](src|messages)["']""")
DUNG_CSDL = re.compile(r"^from test_\w+ import (?:\([^)]*\bpg\b|[^\n#(]*\bpg\b)|^def pg\(", re.M)


def _doc(t):
    with open(t, encoding="utf-8") as f:
        return f.read()


def _cac_tep():
    return sorted(t.replace("\\", "/") for t in glob.glob(os.path.join("tests", "test_*.py")))


def dung_csdl(t):
    """Test cần Postgres: dùng fixture `pg` của test_w2_rls (hoặc là test bộ đổi SQL đi cùng)."""
    return t.endswith("/test_c0_neon.py") or bool(DUNG_CSDL.search(_doc(t)))


def tep_csdl():
    return [t for t in _cac_tep() if dung_csdl(t)]


def phan_csdl(phan):
    return [t for t in tep_csdl() if (t in CSDL_NANG) == (phan == 1)]


def tep_lien_quan():
    return [t for t in _cac_tep() if DOC_NGOAI.search(_doc(t)) and not dung_csdl(t)]


def chi_gom(tep_doi, mau):
    return bool(tep_doi) and all(mau.fullmatch(t) or TEP_TEST.fullmatch(t) for t in tep_doi)


def chon(tep_doi):
    """(danh sách phần Windows, danh sách tệp test đã đổi)."""
    if not chi_gom(tep_doi, NGOAI_KIOSK):
        return DAY_DU, []
    test = sorted(t for t in tep_doi if TEP_TEST.fullmatch(t))
    return (["doi"], test) if test else ([], [])


def chon_csdl(tep_doi):
    """(danh sách phần, danh sách tệp khi phần là "doi")."""
    if not chi_gom(tep_doi, NGOAI_CSDL):
        return CSDL, []
    web_src = any(t.startswith(("web/src/", "web/messages/")) for t in tep_doi)
    can = [t for t in tep_csdl() if t in tep_doi or (web_src and DOC_WEB_SRC.search(_doc(t)))]
    return (["doi"], can) if can else ([], [])


def main(argv):
    if argv[1] == "--lien-quan":
        print(" ".join(tep_lien_quan()))
        return 0
    if argv[1] == "--csdl":
        print(" ".join(phan_csdl(int(argv[2]))))
        return 0
    su_kien, co_so = argv[1], argv[2]
    tep = []
    if su_kien in ("pull_request", "push"):
        kq = subprocess.run(["git", "diff", "--name-only", "--no-renames", "-z", co_so + "...HEAD"],
                            capture_output=True, encoding="utf-8")
        tep = [t for t in kq.stdout.split("\0") if t] if kq.returncode == 0 else []
    phan, test = chon(tep)
    if test:
        test = [t for t in test if os.path.exists(t)]  # tệp test đã xoá thì không có gì để chạy
        phan = phan if test else []
    csdl, can_csdl = chon_csdl(tep)
    print("phan=" + json.dumps(phan))
    print("tep_doi=" + " ".join(test))
    print("linux=" + ("day_du" if phan == DAY_DU else "lien_quan"))
    print("csdl=" + json.dumps(csdl))
    print("tep_csdl=" + " ".join(can_csdl))
    print("trinh_duyet=" + json.dumps([] if chi_gom(tep, NGOAI_TRANG) else TRINH_DUYET))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
