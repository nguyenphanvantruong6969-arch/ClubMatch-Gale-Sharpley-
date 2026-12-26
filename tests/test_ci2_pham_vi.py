"""CI2: chọn phần Windows theo tệp đã đổi. Test hàm thuần của .github/pham_vi_ci.py và chỗ nối trong tests.yml."""
import importlib.util
import json
import os

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("pham_vi_ci", os.path.join(GOC, ".github", "pham_vi_ci.py"))
pv = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pv)

DAY_DU = [1, 2, 3, 4, 5, 6, 7, 8, 9]


def test_chi_web_va_tai_lieu_thi_bo_windows():
    assert pv.chon(["web/src/app/page.tsx", "docs/a.md", "CHANGELOG.md", ".github/workflows/web.yml"]) == ([], [])


def test_them_test_thi_chi_chay_test_do():
    assert pv.chon(["web/a.ts", "tests/test_b.py", "tests/test_a.py"]) == (["doi"], ["tests/test_a.py", "tests/test_b.py"])


@pytest.mark.parametrize("tep", [
    "api.py", "rbda_priority_pipeline.py", "js/05_quan_ly.js", "index.html", "requirements.txt", "kiosk.spec",
    "tests/conftest.py", "tests/_mo_muc.py", "tests/du_lieu_ws/a.csv", "du_lieu_test/a.csv", "pyproject.toml",
    ".github/workflows/tests.yml", ".github/chia_test.py", ".github/pham_vi_ci.py", "tep_moi_chua_biet",
    "tests/test_a b.py", "tests/test_$(id).py", "webx/a.ts",
])
def test_tep_khac_thi_chay_du(tep):
    assert pv.chon(["web/a.ts", "tests/test_a.py", tep]) == (DAY_DU, [])


def test_khong_biet_doi_gi_thi_chay_du():
    assert pv.chon([]) == (DAY_DU, [])


def test_ngoai_pull_request_luon_chay_du(capsys):
    for su_kien in ("push", "workflow_dispatch"):
        assert pv.main(["x", su_kien, "commit-khong-co"]) == 0
        ra = dict(d.split("=", 1) for d in capsys.readouterr().out.splitlines())
        assert json.loads(ra["phan"]) == DAY_DU and ra["tep_doi"] == ""


def test_git_loi_thi_chay_du(capsys):
    assert pv.main(["x", "pull_request", "commit-khong-co"]) == 0
    assert json.loads(capsys.readouterr().out.splitlines()[0].split("=", 1)[1]) == DAY_DU


def test_tests_yml_thieu_ket_qua_thi_chay_du():
    with open(os.path.join(GOC, ".github", "workflows", "tests.yml"), encoding="utf-8") as f:
        yml = f.read()
    assert "fromJSON(needs.bat-bien.outputs.phan || '%s')" % json.dumps(DAY_DU) in yml
    assert "!cancelled() && needs.bat-bien.outputs.phan != '[]'" in yml
