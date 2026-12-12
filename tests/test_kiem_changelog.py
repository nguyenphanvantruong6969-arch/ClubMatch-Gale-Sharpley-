"""TL1: luật 6 (ghi CHANGELOG khi sửa mã) do CI kiểm — test hàm thuần của .github/kiem_changelog.py."""
import importlib.util
import os

_p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".github", "kiem_changelog.py")
_spec = importlib.util.spec_from_file_location("kiem_changelog", _p)
kc = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kc)


def test_sua_ma_khong_ghi_changelog_bi_bat():
    assert kc.thieu_changelog(["api.py", "js/05_quan_ly.js", "README.md"]) == ["api.py", "js/05_quan_ly.js"]


def test_co_changelog_thi_dat():
    assert kc.thieu_changelog(["api.py", "CHANGELOG.md"]) == []


def test_chi_test_va_tai_lieu_thi_dat():
    assert kc.thieu_changelog(["tests/test_x.py", "docs/a.md", ".github/workflows/tests.yml", "CLAUDE.md"]) == []
