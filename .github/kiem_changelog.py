"""TL1 — luật làm việc 6 do máy giữ: diff đụng mã sản phẩm thì phải đụng CHANGELOG.md.

    python .github/kiem_changelog.py <commit cơ sở>

Mã thoát 0 = đạt, 1 = sửa mã sản phẩm mà không ghi CHANGELOG.md.
"""
import subprocess
import sys

DUOI_MA = (".py", ".js", ".html", ".css", ".spec", ".bat", ".ps1")
NGOAI = ("tests/", "tests_stress/", "docs/", "du_lieu_test/", ".github/", ".claude/", "mau_forms_thi_clb/", "poster/")


def la_ma_san_pham(duong: str) -> bool:
    return duong.endswith(DUOI_MA) and not duong.startswith(NGOAI)


def thieu_changelog(tep_doi: list[str]) -> list[str]:
    """Trả các tệp mã sản phẩm đã đổi nếu CHANGELOG.md không đổi; rỗng = đạt."""
    if "CHANGELOG.md" in tep_doi:
        return []
    return [t for t in tep_doi if la_ma_san_pham(t)]


def main(argv):
    co_so = argv[1]
    tep = subprocess.run(["git", "diff", "--name-only", co_so + "...HEAD"], check=True,
                         capture_output=True, text=True).stdout.split()
    thieu = thieu_changelog(tep)
    if thieu:
        print("::error::Sửa mã sản phẩm mà không ghi CHANGELOG.md (luật 6): " + ", ".join(thieu[:10]))
        return 1
    print("CHANGELOG: đạt (%d tệp đổi)" % len(tep))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
