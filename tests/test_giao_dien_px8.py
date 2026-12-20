"""PX8 — trau chuốt giao diện kiosk: token dùng chung với web (DESIGN.md), vòng focus MỘT kiểu, chuyển động có
phương án tĩnh. Bảng màu KHÔNG đổi. Phần tĩnh đọc style.css; phần Chromium đo giá trị tính toán thật."""
import os
import re
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS = open(os.path.join(GOC, "style.css"), encoding="utf-8").read()

# Bảng màu gốc của kiosk (Truong: «keep the colours») — khoá để PX8 không lỡ tay đổi.
MAU_GOC = {
    "--ink": "#1C2321", "--ink-soft": "#3A423F", "--slate": "#5B6570", "--paper": "#F3F4F1",
    "--paper-raised": "#FFFFFF", "--paper-hover": "#E9EAE5", "--hairline": "#DBDCD5", "--gold": "#C98A1F",
    "--gold-soft": "#F1DFB8", "--moss": "#3F6B52", "--moss-soft": "#DCE9E0", "--rust": "#B84A3E",
    "--rust-soft": "#F3DCD9", "--gold-text": "#7A5210", "--rust-text": "#9A3A30", "--focus-ring": "#173F8C",
}


def _khai_bao(ten):
    m = re.search(r"^\s*" + re.escape(ten) + r"\s*:\s*([^;]+);", CSS, re.M)
    return m.group(1).strip() if m else None


def test_bang_mau_goc_khong_doi():
    for ten, gia_tri in MAU_GOC.items():
        assert _khai_bao(ten) == gia_tri, ten


def test_token_chung_voi_web():
    # DESIGN.md: rounded sm 6 / md 10; chuyển động 150–250 ms (portal), một đường cong ease-out.
    assert _khai_bao("--radius-sm") == "6px" and _khai_bao("--radius-md") == "10px"
    for ten in ("--dur-fast", "--dur-base", "--dur-slow", "--sp-xs", "--sp-sm", "--sp-md", "--sp-lg", "--focus-w", "--focus-off"):
        assert _khai_bao(ten), ten
    ms = {t: int(re.match(r"(\d+)ms", _khai_bao(t)).group(1)) for t in ("--dur-fast", "--dur-base", "--dur-slow")}
    assert ms["--dur-fast"] < ms["--dur-base"] < ms["--dur-slow"] <= 250, ms


def test_goc_bo_tron_dung_token():
    # 10px / 6px chữ trần là hai giá trị của token: phải gọi token để đổi một chỗ ăn cả giao diện.
    tran = re.findall(r"border-radius:\s*(10px|6px)\s*[;}]", CSS)
    assert tran == [], f"{len(tran)} chỗ còn border-radius chữ trần"


def test_vong_focus_chi_mot_kieu():
    # Vòng focus bàn phím luôn là --focus-ring (hoặc xanh nhạt cho nền tối). Không dùng màu dữ liệu (--chart-*) làm vòng focus.
    xau = re.findall(r"[^{}]*:focus-visible[^{}]*\{[^}]*outline:[^;}]*var\(--chart-[a-z]+\)", CSS)
    assert xau == [], xau
    # Thẻ dùng `outline: none` ở :focus-visible phải bù bằng vòng khác ≥ 3:1 (không chỉ --gold-soft).
    for m in re.finditer(r"([^{}]+):focus-visible\s*\{([^}]*)\}", CSS):
        if "outline: none" in m.group(2) and "box-shadow" in m.group(2):
            assert "var(--gold-soft)" not in m.group(2), m.group(1).strip()


def test_chuyen_dong_dung_token():
    for m in re.finditer(r"transition:\s*([^;]+);", CSS):
        gia_tri = m.group(1)
        if gia_tri.strip() == "none":
            continue
        assert not re.search(r"(?<![\w-])\d*\.?\d+m?s\b", gia_tri), "thời lượng chữ trần: " + gia_tri
        assert not re.search(r"\bease\b(?!-)", gia_tri), "đường cong chữ trần: " + gia_tri


def test_co_phuong_an_giam_chuyen_dong():
    assert re.search(r"@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after", CSS)
    assert "html.tat-hieu-ung" in CSS


def test_khong_tai_blob_khong_phu_thuoc_ngoai():
    for duong in ("index.html", "chung.js", "i18n.js") + tuple("js/" + f for f in os.listdir(os.path.join(GOC, "js"))):
        txt = open(os.path.join(GOC, duong), encoding="utf-8").read()
        assert not re.search(r"(href|src)\s*=\s*[\"']https?://", txt), duong
        assert "URL.createObjectURL" not in txt or duong.endswith("i18n.js"), duong
    assert not re.search(r"@import\s+url\(\s*[\"']?https?://", CSS)


# ---- Chromium thật ----
pytest.importorskip("playwright", reason="chưa cài playwright")
import test_giao_dien_chay as base  # noqa: E402

api = base.api
mo_trang = base.mo_trang

DO_FOCUS = """(sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length && !x.disabled); if (!e) return null;
  e.focus({focusVisible: true});
  const c = getComputedStyle(e); return {mau: c.outlineColor, dai: c.outlineWidth, kieu: c.outlineStyle, lech: c.outlineOffset}; }"""


@pytest.mark.parametrize("sel", [".btn-primary", ".btn-secondary", ".text-input", ".kpi-o", ".nav-item"])
def test_chromium_vong_focus_la_focus_ring(api, mo_trang, sel):
    page, _ = mo_trang()[:2]
    page.set_viewport_size({"width": 1400, "height": 1000})
    # Phần tử có thể nằm ở tab chưa mở: dựng một bản tạm cho đúng lớp CSS để đo (ô nhập / thẻ KPI không ở màn đầu).
    page.evaluate("""(sel) => { const e = document.createElement(sel === '.text-input' ? 'input' : 'button'); e.className = sel.slice(1);
        e.style.cssText = 'position:fixed;left:300px;top:300px;z-index:99'; e.textContent = 'x'; document.body.appendChild(e); }""", sel)
    r = page.evaluate(DO_FOCUS, sel)
    assert r is not None
    mau_mong = "rgb(156, 194, 255)" if sel == ".nav-item" else "rgb(23, 63, 140)"
    assert r["kieu"] == "solid" and r["mau"] == mau_mong and r["dai"] == "2px", r


def test_chromium_bo_tron_the_dung_token(api, mo_trang):
    page, _ = mo_trang()[:2]
    r = page.evaluate("""() => { const e = document.querySelector('.btn'); return getComputedStyle(e).borderTopLeftRadius; }""")
    assert r == "6px"


def test_chromium_giam_chuyen_dong_tat_transition(api, mo_trang):
    page, _ = mo_trang()[:2]
    page.emulate_media(reduced_motion="reduce")
    ms = page.evaluate("""() => parseFloat(getComputedStyle(document.querySelector('.btn')).transitionDuration.split(',')[0]) * 1000""")
    assert ms <= 1, ms
