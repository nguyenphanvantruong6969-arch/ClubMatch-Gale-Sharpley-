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


# ---- Lô 2: khoảng cách, thứ bậc nút, bảng, trạng thái rỗng ----
def test_lo2_css_dung_token_khoang_cach_va_bang():
    khoi = CSS[CSS.index("PX8 — LÔ 2"):]
    assert "padding: var(--sp-lg)" in khoi                                   # khung: một lề
    assert re.search(r"\.data-table th\s*\{[^}]*position:\s*sticky", khoi)    # tiêu đề bảng dính
    assert "font-variant-numeric: tabular-nums" in khoi
    assert re.search(r"\[aria-busy=\"true\"\][^{]*\{[^}]*cursor:\s*progress", khoi)
    assert ":where(tbody tr:nth-child(even))" in khoi
    assert ":where(.data-table th)" in khoi                         # kẻ sọc nhẹ, không thắng lớp trạng thái hàng


KIEU_NUT = """() => { const mk = (c) => { const b = document.createElement('button'); b.className = 'btn ' + c; b.textContent = 'Aa';
    b.style.cssText = 'position:fixed;left:10px;top:10px'; document.body.appendChild(b); const r = b.getBoundingClientRect().height; b.remove(); return r; };
  return ['btn-primary', 'btn-secondary', 'btn-danger', 'btn-nho btn-secondary'].map(mk); }"""


def test_chromium_nut_cung_chieu_cao(api, mo_trang):
    page, _ = mo_trang()[:2]
    h = page.evaluate(KIEU_NUT)
    assert h[0] == h[1] == h[2] and h[0] >= 36 and h[3] < h[0], h   # .btn-nho vẫn gọn


def test_chromium_khung_bang_va_rong(api, mo_trang):
    page, _ = mo_trang()[:2]
    page.set_viewport_size({"width": 1400, "height": 1000})
    r = page.evaluate("""() => {
      const p = document.createElement('div'); p.className = 'panel'; p.style.cssText = 'position:fixed;left:0;top:0;width:600px;z-index:99';
      p.innerHTML = '<div class="empty-state">x</div><table class="data-table"><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr><tr><td>2</td></tr></tbody></table>';
      document.body.appendChild(p);
      const th = getComputedStyle(p.querySelector('th')), td2 = getComputedStyle(p.querySelectorAll('tbody tr')[1].children[0]),
            td1 = getComputedStyle(p.querySelectorAll('tbody tr')[0].children[0]), es = getComputedStyle(p.querySelector('.empty-state'));
      return {pad: getComputedStyle(p).paddingLeft, pos: th.position, bg: th.backgroundColor, zebra: getComputedStyle(p.querySelectorAll('tbody tr')[1]).backgroundColor !== getComputedStyle(p.querySelectorAll('tbody tr')[0]).backgroundColor,
              tnum: td1.fontVariantNumeric, esPad: es.paddingTop}; }""")
    r2 = page.evaluate("""() => { const t = document.createElement('table'); t.className = 'data-table gt2-bang-cuon'; t.style.cssText = 'position:fixed;left:0;top:0;z-index:99';
      t.innerHTML = '<thead><tr><th>A</th></tr></thead>'; document.body.appendChild(t); const x = getComputedStyle(t.querySelector('th')).backgroundColor; return x; }""")
    assert r2 != "rgb(255, 255, 255)", "nền riêng .gt2-bang-cuon th phải thắng"
    assert r["pad"] == "24px" and r["pos"] == "sticky" and r["bg"] != "rgba(0, 0, 0, 0)" and r["zebra"] and "tabular-nums" in r["tnum"], r
    assert r["esPad"] == "24px", r


def test_chromium_nut_ban_con_tro_cho(api, mo_trang):
    page, _ = mo_trang()[:2]
    c = page.evaluate("""() => { const b = document.createElement('button'); b.className = 'btn btn-primary'; b.setAttribute('aria-busy', 'true');
      b.style.cssText = 'position:fixed;left:10px;top:10px'; document.body.appendChild(b); return getComputedStyle(b).cursor; }""")
    assert c == "progress"
