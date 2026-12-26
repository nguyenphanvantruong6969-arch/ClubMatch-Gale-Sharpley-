"""CI2, CI4: chọn job CI theo tệp đã đổi. Test hàm thuần của .github/pham_vi_ci.py và chỗ nối trong tests.yml."""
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
    assert "!cancelled() && needs.bat-bien.outputs.linux != 'lien_quan'" in yml


def test_web_yml_thieu_ket_qua_thi_chay_du():
    with open(os.path.join(GOC, ".github", "workflows", "web.yml"), encoding="utf-8") as f:
        yml = f.read()
    for ten, day_du in (("csdl", pv.CSDL), ("trinh_duyet", pv.TRINH_DUYET)):
        assert "fromJSON(needs.pham-vi.outputs.%s || '%s')" % (ten, json.dumps(day_du)) in yml
        assert "!cancelled() && needs.pham-vi.outputs.%s != '[]'" % ten in yml


@pytest.fixture
def o_goc(monkeypatch):
    monkeypatch.chdir(GOC)


def test_csdl_theo_tep_da_doi(o_goc):
    assert pv.chon_csdl(["web/tests/a.test.ts", "docs/a.md", "tests/test_so_nhap.py"]) == ([], [])
    for tep in ("web/neon/migrations/a.sql", "web/api/phan_bo/chay.py", "scripts/neon/chuyen_doi.py", "requirements-dev.txt",
                ".github/workflows/web.yml", "tests/conftest.py", "tep_la"):
        assert pv.chon_csdl(["web/src/a.ts", tep]) == (pv.CSDL, []), tep
    assert pv.chon_csdl([]) == (pv.CSDL, [])
    phan, tep = pv.chon_csdl(["web/src/a.ts", "tests/test_md4_vao_bang_ma.py"])
    # Đổi mã web: chạy các test CSDL đọc mã web, cùng test CSDL vừa đổi.
    assert phan == ["doi"] and {"tests/test_w3_rls.py", "tests/test_dn1_email_chua_xac_minh.py", "tests/test_sl1_ten_cot_nhat_ky.py",
                                "tests/test_md4_vao_bang_ma.py"} <= set(tep) and len(tep) < 12


def test_trinh_duyet_chi_bo_khi_trang_khong_doi():
    assert pv.chi_gom(["web/neon/migrations/a.sql", "web/tests/a.test.ts", "docs/a.md"], pv.NGOAI_TRANG)
    for tep in ("web/src/a.ts", "web/messages/vi.json", "web/next.config.ts", "web/scripts/kiem-csp.mjs", "web/package.json", "api.py"):
        assert not pv.chi_gom(["docs/a.md", tep], pv.NGOAI_TRANG), tep


def test_moi_tep_csdl_deu_duoc_chia_dung_mot_lan(o_goc):
    phan = [pv.phan_csdl(k) for k in pv.CSDL]
    tat_ca = [t for p in phan for t in p]
    assert sorted(tat_ca) == pv.tep_csdl() and all(phan)
    # Tệp nào nhắc tới test_w2_rls mà nhận fixture pg thì phải có mặt.
    assert {"tests/test_c0_neon.py", "tests/test_c1_fix1.py", "tests/test_w2_rls.py", "tests/test_nc1_ngay_nghi.py"} <= set(tat_ca)


def test_lien_quan_gom_test_doc_web_va_tai_lieu(o_goc):
    tep = set(pv.tep_lien_quan())
    assert {"tests/test_ci2_pham_vi.py", "tests/test_gl3_cong_dong_co.py", "tests/test_av1_asvs.py", "tests/test_tai_lieu_dong_bo.py",
            "tests/test_w0_dong_co_web.py"} <= tep
    assert not tep & set(pv.tep_csdl())


def test_chay_rai_khong_sot_test():
    spec = importlib.util.spec_from_file_location("chay_rai", os.path.join(GOC, ".github", "chay_rai.py"))
    cr = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(cr)
    ds = list("abcdefghijk")
    phan = cr.rai(ds, 4)
    assert sorted(t for p in phan for t in p) == ds and max(map(len, phan)) - min(map(len, phan)) <= 1
    assert cr.rai(["a"], 4) == [["a"]]
    assert cr.so_da_chay("..F\n1 failed, 2 passed, 3 skipped, 1 warning in 2.0s\n") == 6
    assert cr.so_da_chay("") == 0
