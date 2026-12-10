"""UX7: đánh bóng giao diện — (1) chữ trung tính, không gọi học sinh là «em»; (2) chuyển động nhẹ và tắt được khi giảm chuyển động;
(3) MỘT điểm nhìn chính ở màn đầu. Phần Chromium dùng dữ liệu MÔ PHỎNG (1 học sinh, 1 CLB Tự do)."""
import glob
import os
import re
import tempfile

import pytest

pytest.importorskip("playwright", reason="chưa cài playwright")
from playwright.sync_api import sync_playwright  # noqa: E402

import browser_host  # noqa: E402
import workspace as ws  # noqa: E402
from _trinh_duyet import CHROMIUM  # noqa: E402
from api import PipelineAPI  # noqa: E402

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MK = "matkhau"
RE_EM = re.compile(r"(?<![\w])[Ee]m(?![\w])")


def _doc(ten):
    with open(os.path.join(GOC, ten), encoding="utf-8") as f:
        return f.read()


def _ok(r):
    assert r["ok"] and r["errors"] == [], r
    return r["data"]


@pytest.fixture(scope="module")
def trang():
    """(cổng đăng ký đang mở giai đoạn học sinh, trang Xếp CLB của sổ trống)."""
    if CHROMIUM is None:
        pytest.skip("khong tim thay Chromium")
    api = PipelineAPI(os.path.join(tempfile.mkdtemp(), "app.db"))
    _ok(api.dk_khoi_tao(MK, "TRUONG7", ["T2"], [9, 12]))
    qt = _ok(api.dk_dang_nhap("quan_tri", "", MK))["token"]
    _ok(api.dk_phong_luu(qt, "P1", 40))
    _ok(api.dk_hs_nap_danh_sach(qt, "H01\tHS 01 (mô phỏng)\t10A1"))
    pin_gv = {x["ten"]: x["pin"] for x in _ok(api.dk_gv_tao_hang_loat(qt, "Cô An"))["da_tao"]}
    _ok(api.dk_chuyen_giai_doan(qt, "gv_dang_ky"))
    tk = _ok(api.dk_dang_nhap("giao_vien", "Cô An", pin_gv["Cô An"]))["token"]
    phong = {p["ten"]: p["phong_id"] for p in _ok(api.dk_phong_danh_sach(tk))}
    cid = _ok(api.dk_clb_luu(tk, {"ten": "Cờ vua", "loai": "Tự do", "phong_id": phong["P1"], "chi_tieu": None, "buoi": "T2",
                                  "khoi_tu": 9, "khoi_den": 12, "mo_ta": "mô phỏng", "yeu_cau": "Không"}))["clb_id"]
    _ok(api.dk_chuyen_giai_doan(qt, "duyet", True))
    _ok(api.dk_clb_duyet(qt, cid, "duyet"))
    _ok(api.dk_chuyen_giai_doan(qt, "hs_dang_ky"))
    pin = _ok(api.dk_hs_dat_lai_pin(qt, "H01"))["pin"]
    tmp = tempfile.mkdtemp()
    goc, xuat = os.path.join(tmp, "g"), os.path.join(tmp, "x")
    os.makedirs(goc)
    os.makedirs(xuat)
    slug = ws.tao(goc, "Truong hoc", None)
    api2 = PipelineAPI(ws.duong_dan_db(goc, slug), thu_muc_xuat=xuat, thu_muc_goc_ws=goc, ws_da_chon=True)
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=CHROMIUM, args=["--no-sandbox"])
        dk = br.new_page(bypass_csp=True, viewport={"width": 1100, "height": 800})
        dk.goto(browser_host.serve(api, GOC, "dang_ky.html", open_browser=False))
        dk.wait_for_selector(".dk-cua")
        dk.pin = pin
        ad = br.new_page(bypass_csp=True, viewport={"width": 1280, "height": 800})
        ad.goto(browser_host.serve(api2, GOC, "index.html", open_browser=False))
        ad.wait_for_selector("#view-pipeline[data-trang-thai='trong']", state="attached")
        yield dk, ad
        br.close()


def test_chu_dang_ky_khong_goi_em():
    """Chuỗi chữ trong js/dang_ky*.js và i18n.js không còn đại từ «em» (bỏ chú thích)."""
    loi = []
    for tep in sorted(glob.glob(os.path.join(GOC, "js", "dang_ky*.js"))) + [os.path.join(GOC, "i18n.js")]:
        ma = re.sub(r"/\*.*?\*/", "", _doc(os.path.relpath(tep, GOC)), flags=re.S)
        for dong in ma.splitlines():
            dong = re.sub(r"(?<![:\"'])//.*$", "", dong)
            loi += [os.path.basename(tep) + ": " + s for s in re.findall(r'"[^"\n]*"', dong) if RE_EM.search(s)]
    assert not loi, loi[:5]


def test_chuyen_dong_nam_trong_no_preference_va_tat_khi_giam():
    css = _doc("style.css")
    khoi = css[css.index("/* UX7 "):]
    assert "ux7Vao" in khoi and "prefers-reduced-motion: no-preference" in khoi
    dau_reduce = khoi.index("prefers-reduced-motion: reduce")
    assert "animation: none" in khoi[dau_reduce:]
    # mọi dòng đặt animation: ux7Vao đứng sau mở no-preference và trước khối reduce
    assert all(khoi.index("no-preference") < m.start() < dau_reduce for m in re.finditer(r"animation: ux7Vao", khoi))


def test_thoi_luong_chuyen_dong_trong_khoang_150_300ms():
    khoi = _doc("style.css")
    khoi = khoi[khoi.index("/* UX7 "):]
    for ms in re.findall(r"ux7Vao (\d+)ms|transform (\d+)ms", khoi):
        assert 150 <= int([x for x in ms if x][0]) <= 300


def test_cong_dang_ky_the_vai_tro_dang_mo_noi_bat(trang):
    dk, _ = trang
    mo = dk.locator(".dk-cua.dk-cua-mo")
    assert mo.count() == 1 and "Học sinh" in mo.inner_text()
    assert dk.locator(".dk-cua").count() == 3
    assert not RE_EM.search(dk.locator("#dkApp").inner_text())


def test_man_hoc_sinh_khong_con_em_va_nut_chinh_ro(trang):
    dk, _ = trang
    dk.get_by_role("button", name="Học sinh", exact=True).click()
    dk.fill("input[name=ten]", "H01")
    dk.fill("input[name=ma]", dk.pin)
    dk.get_by_role("button", name="Đăng nhập").click()
    dk.get_by_role("heading", name="Xác nhận học sinh").wait_for()
    assert not RE_EM.search(dk.locator("#dkApp").inner_text())
    chinh = dk.get_by_role("button", name="Đúng học sinh này", exact=True)
    assert chinh.evaluate("e => e.classList.contains('btn-primary')")
    assert dk.get_by_role("button", name="Không phải học sinh này").evaluate("e => e.classList.contains('btn-secondary')")
    chinh.click()
    dk.wait_for_selector("text=Buổi T2")
    chu = dk.locator("#dkApp").inner_text()
    assert not RE_EM.search(chu), RE_EM.search(chu)
    assert dk.locator("#dkApp .btn-primary:visible").count() == 1          # MỘT nút vàng: «Tiếp»
    them = dk.locator("button:has-text('+ Thêm')").first
    assert them.evaluate("e => getComputedStyle(e).fontWeight") == "700"   # việc chính của bước rõ hơn nút phụ thường


def test_trang_xep_clb_trong_o_tha_tep_la_tam_diem(trang):
    _, ad = trang
    ad.wait_for_timeout(400)
    kt = ad.evaluate("""() => {
      const z = document.querySelector('#dropZone'), b = document.querySelector('#viecTiepTheoNut');
      const cs = e => getComputedStyle(e);
      return {zCao: z.getBoundingClientRect().height, zFont: parseFloat(cs(z.querySelector('.drop-zone-main')).fontSize),
              bNen: b && b.checkVisibility() ? cs(b).backgroundColor : null};
    }""")
    assert kt["zCao"] >= 120 and kt["zFont"] >= 20
    assert kt["bNen"] in (None, "rgb(243, 244, 241)")                      # nút «Nạp sổ» lùi về màu giấy, không tranh với ô thả tệp
