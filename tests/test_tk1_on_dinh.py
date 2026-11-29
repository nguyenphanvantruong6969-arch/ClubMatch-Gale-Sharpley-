"""TK1 — giao diện kiosk "tự nhiên, ổn định" (Chromium thật; dữ liệu MÔ PHỎNG, không phải khảo sát thật).

Lô L1: token (thang chữ, thang khoảng cách, chiều cao điều khiển 36/44, bo góc, bóng, thời lượng) và
`scrollbar-gutter: stable`. Cổng đăng ký (`.dk-*`) không thuộc phạm vi: bị loại khỏi phép đếm tĩnh.
Các lô sau (L2 nút/ô nhập, L3 tab/thanh cảnh báo) thêm test vào CÙNG tệp này, dùng chung fixture `mo_ux5a`.
"""

import os
import re

from _ux5a_chung import GOC, mo_ux5a  # noqa: F401

CSS = os.path.join(GOC, "style.css")
THE_QUAN_TRI = ["pipeline", "fallback", "scoring", "results", "others", "admin"]
RE_PX = re.compile(r"^(-?[\d.]+)px$")


def _khoi_css(text):
    """[(bộ chọn, thân)] của mọi khối trong style.css, đi sâu vào @media / @supports; bỏ chú thích."""
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    kq, sau, buf, sel, bd = [], 0, "", "", 0
    for i, c in enumerate(text):
        if c == "{":
            if sau == 0:
                sel, buf, bd = buf.strip(), "", i + 1
            sau += 1
        elif c == "}":
            sau -= 1
            if sau == 0:
                than = text[bd:i]
                if sel.startswith(("@media", "@supports")):
                    kq += _khoi_css(than)
                elif not sel.startswith("@"):
                    kq.append((sel, than))
                buf = ""
        elif sau == 0:
            buf += c
    return kq


def _co_chu_goc(text):
    m = re.search(r"html,\s*body\s*\{[^}]*font-size:\s*([\d.]+)px", text)
    return float(m.group(1)) if m else 16.0


def _co_chu_px(gt, rem_px):
    gt = gt.replace("!important", "").strip()
    if gt in ("0", "inherit", "initial", "unset") or gt.startswith("var("):
        return None                              # token: được đếm qua định nghĩa trên :root
    if gt.endswith("rem"):
        return round(float(gt[:-3]) * rem_px, 2)
    if gt.endswith("em") or gt.endswith("%"):
        return None                              # tương đối theo cha: không phải bậc chữ độc lập
    m = RE_PX.match(gt)
    return float(m.group(1)) if m else None


def test_so_co_chu_khac_nhau_trong_style_css_toi_da_tam():
    """Kiểm nhận (d): ≤ 8 cỡ chữ khác nhau (đã quy ra px) ngoài cổng đăng ký; thang chữ nằm trên :root."""
    text = open(CSS, encoding="utf-8").read()
    rem_px = _co_chu_goc(text)
    khoi = _khoi_css(text)
    token = {}
    for sel, than in khoi:
        if sel.strip() == ":root":
            for ten, gt in re.findall(r"(--fs-[\w]+):\s*([^;]+);", than):
                token[ten] = _co_chu_px(gt, rem_px)
    assert len(token) == 6 and all(token.values()), token
    cac = set(token.values())
    for sel, than in khoi:
        if "dk-" in sel:
            continue
        for gt in re.findall(r"(?<![-\w])font-size:\s*([^;}]+)", than):
            gt = gt.strip()
            m = re.fullmatch(r"var\((--fs-[\w]+)\)", gt)
            if m:
                assert m.group(1) in token, gt
                continue
            px = _co_chu_px(gt, rem_px)
            if px is not None:
                cac.add(px)
    assert len(cac) <= 8, sorted(cac)


def test_token_khoang_cach_cao_do_ban_kinh_tren_root(mo_ux5a):  # noqa: F811
    page, api, loi = mo_ux5a("quan_tri")
    v = page.evaluate("""() => { const s = getComputedStyle(document.documentElement);
      return ['--sp-1','--sp-2','--sp-3','--sp-4','--sp-5','--sp-6','--sp-7','--control-h-sm','--control-h',
              '--radius-sm','--radius-md','--radius-pill','--shadow-1','--shadow-2','--dur-1','--dur-2']
        .map(k => [k, s.getPropertyValue(k).trim()]); }""")
    d = dict(v)
    assert [d["--sp-%d" % i] for i in range(1, 8)] == ["4px", "8px", "12px", "16px", "24px", "32px", "48px"], d
    assert (d["--control-h-sm"], d["--control-h"]) == ("36px", "44px"), d
    assert (d["--radius-sm"], d["--radius-md"], d["--radius-pill"]) == ("6px", "10px", "999px"), d
    assert d["--shadow-1"] and d["--shadow-2"] and d["--dur-1"] and d["--dur-2"], d
    assert not loi, loi


def test_gutter_thanh_cuon_on_dinh_va_h1_cung_toa_do_trai(mo_ux5a):  # noqa: F811
    """Phát hiện 1: thẻ dài có thanh cuộn, thẻ ngắn không → nội dung nhảy ngang. `scrollbar-gutter: stable`
    giữ chỗ; `h1` của mọi thẻ cùng toạ độ trái (kiểm nhận b)."""
    page, api, loi = mo_ux5a("quan_tri")
    assert page.evaluate("getComputedStyle(document.documentElement).scrollbarGutter").startswith("stable")
    trai = {}
    for tab in THE_QUAN_TRI:
        page.locator('.nav-item[data-tab="%s"]' % tab).click()
        page.wait_for_selector("#view-%s" % tab, state="visible")
        trai[tab] = page.evaluate(
            "(t) => document.querySelector('#view-' + t + ' h1').getBoundingClientRect().left", tab)
    assert len({round(x, 1) for x in trai.values()}) == 1, trai
    assert not loi, loi


# ---------------------------------------------------------------- L2: một hệ điều khiển
JS_CAO = """(sel) => {
  const vis = e => e.checkVisibility({checkVisibilityCSS: true});
  const q = 'button, select, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), summary';
  return Array.from(document.querySelector(sel).querySelectorAll(q))
    .filter(e => vis(e) && !e.closest('tbody') && !e.closest('thead') && !e.closest('.menu-khac-hop'))
    .map(e => [e.id || e.className || e.tagName, Math.round(e.getBoundingClientRect().height * 10) / 10]);
}"""


def test_thanh_cong_cu_ket_qua_moi_dieu_khien_cung_chieu_cao(mo_ux5a):  # noqa: F811
    """Kiểm nhận (a): tab phân đoạn, ô chọn, nút xám, nút thả xuống, nút vàng cùng một hàng cùng cao (44 px)."""
    page, api, loi = mo_ux5a("quan_tri")
    cao = page.evaluate(JS_CAO, "#kqThanhCongCu")
    assert len(cao) >= 7, cao
    assert {c for _, c in cao} == {44}, cao
    assert not loi, loi


def test_nut_goi_y_chi_tieu_la_nut_phu_khong_vien_den_khong_bong_den(mo_ux5a):  # noqa: F811
    page, api, loi = mo_ux5a("quan_tri")
    nut = page.locator("#btnCt1Mo")
    cls = nut.get_attribute("class") or ""
    assert "btn-secondary" in cls and "btn-goi-y" not in cls and "btn-primary" not in cls, cls
    st = nut.evaluate("""e => { const b = getComputedStyle(e), t = getComputedStyle(e, '::before');
        return { vien: b.borderTopWidth, dam: b.fontWeight, truoc: t.content }; }""")
    assert st["vien"] == "1px" and st["dam"] == "600" and st["truoc"] in ("none", "normal"), st
    assert page.evaluate("document.querySelectorAll('#kqThanhCongCu .btn-primary').length") == 1
    assert not loi, loi


def test_o_tim_va_o_chon_cung_kieu_va_cao_bang_nut_cung_hang(mo_ux5a):  # noqa: F811
    """Phát hiện 4 và 8: ô tra cứu to, select và nút thả xuống cùng nền/viền/mũi tên và chiều cao 44 px trong thẻ Kết quả."""
    page, api, loi = mo_ux5a("quan_tri")
    gt = page.evaluate("""() => { const c = getComputedStyle(document.getElementById('gtTim'));
        return [document.getElementById('gtTim').getBoundingClientRect().height, c.backgroundColor, c.borderTopColor]; }""")
    assert gt[0] == 44, gt
    sel = page.evaluate("""() => { const s = document.getElementById('kqChonLop'), c = getComputedStyle(s),
        d = getComputedStyle(document.getElementById('ux1bThemTom'));
        return { bg: c.backgroundColor, vien: c.borderTopColor, mt: c.backgroundImage.includes('svg'),
                 mt2: d.backgroundImage.includes('svg'), app: c.appearance, bg2: d.backgroundColor, vien2: d.borderTopColor }; }""")
    assert sel["mt"] and sel["mt2"] and sel["app"] == "none", sel         # cùng một mũi tên tự vẽ, không mũi tên gốc của trình duyệt
    assert (sel["bg"], sel["vien"]) == (sel["bg2"], sel["vien2"]) == (gt[1], gt[2]), (sel, gt)
    assert not loi, loi


# ---------------------------------------------------------------- L3: một thành phần tab, thanh cảnh báo cố định
JS_TAB = """() => {
  const q = s => Array.from(document.querySelectorAll(s)).filter(e => e.checkVisibility({checkVisibilityCSS: true}));
  const rong = e => Math.round(e.getBoundingClientRect().width * 10) / 10;
  return { kq: q('#kqTang1 .kq-seg-nut').map(rong), ql: q('#qlTabs > .ql-tab').map(rong) };
}"""


def _bam_tab(page, tab):
    page.locator('.nav-item[data-tab="%s"]' % tab).click()
    page.wait_for_selector("#view-%s" % tab, state="visible")
    page.wait_for_timeout(300)


def test_tab_dung_mot_thanh_phan_chung(mo_ux5a):  # noqa: F811
    page, api, loi = mo_ux5a("quan_tri")
    _bam_tab(page, "admin")
    d = page.evaluate("""() => { const f = e => e.className.split(' ');
        return { kq: f(document.getElementById('kqTang1')), ql: f(document.getElementById('qlTabs')),
                 nut: Array.from(document.querySelectorAll('#kqTang1 .kq-seg-nut, #qlTabs > .ql-tab')).map(e => f(e)) }; }""")
    assert "tab-bar" in d["kq"] and "tab-bar" in d["ql"], d
    assert all("tab" in c for c in d["nut"]), d
    kieu = page.evaluate("""() => { const k = e => { const c = getComputedStyle(e);
        return [c.fontSize, c.borderTopLeftRadius, c.minHeight, c.paddingLeft, c.paddingRight]; };
        return [k(document.querySelector('#kqTang1 .kq-seg-nut')), k(document.querySelector('#qlTabs > .ql-tab'))]; }""")
    assert kieu[0] == kieu[1], kieu
    assert not loi, loi


def test_be_rong_tab_khong_doi_khi_chon_va_khi_doi_ngon_ngu(mo_ux5a):  # noqa: F811
    """Kiểm nhận (c): chọn tab (chữ đậm hơn) và đổi vi↔en không làm tab đổi bề rộng, không xô tab bên cạnh."""
    page, api, loi = mo_ux5a("quan_tri")
    kq0 = page.evaluate(JS_TAB)["kq"]
    for i in range(3):
        page.locator("#kqTang1 .kq-seg-nut").nth(i).click()
        page.wait_for_timeout(200)
        assert page.evaluate(JS_TAB)["kq"] == kq0, (i, kq0)
    page.evaluate("window.I18N.setLang('en')")
    page.wait_for_timeout(300)
    assert page.evaluate(JS_TAB)["kq"] == kq0
    page.evaluate("window.I18N.setLang('vi')")
    _bam_tab(page, "admin")
    ql0 = page.evaluate(JS_TAB)["ql"]
    assert len(ql0) >= 3, ql0
    for tab in ("clb", "hs", "cach_xep"):
        page.locator('#qlTabs > .ql-tab[data-ql-tab="%s"]' % tab).click()
        page.wait_for_timeout(200)
        assert page.evaluate(JS_TAB)["ql"] == ql0, (tab, ql0)
    page.evaluate("window.I18N.setLang('en')")
    page.wait_for_timeout(300)
    assert page.evaluate(JS_TAB)["ql"] == ql0
    assert not loi, loi


def test_thanh_viec_tiep_theo_cao_co_dinh_nut_noi_ro_viec(mo_ux5a):  # noqa: F811
    """Phát hiện 5: dải trạng thái nhẹ, cao bằng nhau ở mọi thẻ và mọi ngôn ngữ; nút ghi «Xem <n> … chưa có …»."""
    page, api, loi = mo_ux5a("quan_tri")
    page.wait_for_function("!document.getElementById('viecTiepTheo').hidden")
    cao = {}
    for tab in ("results", "pipeline", "others", "admin"):
        _bam_tab(page, tab)
        cao[tab] = page.evaluate("document.getElementById('viecTiepTheo').getBoundingClientRect().height")
    page.evaluate("window.I18N.setLang('en')")
    page.wait_for_timeout(300)
    cao["en"] = page.evaluate("document.getElementById('viecTiepTheo').getBoundingClientRect().height")
    assert len(set(cao.values())) == 1, cao
    page.evaluate("window.I18N.setLang('vi')")
    page.wait_for_timeout(300)
    st = page.evaluate("""() => { const e = document.getElementById('viecTiepTheo'), c = getComputedStyle(e);
        return { vien: c.borderTopWidth, nut: document.getElementById('viecTiepTheoNut').innerText.trim(),
                 vienNut: getComputedStyle(document.getElementById('viecTiepTheoNut')).borderTopWidth }; }""")
    assert re.fullmatch(r"Xem \d+ .+ chưa có .+", st["nut"]), st
    assert st["vien"] == "1px" and st["vienNut"] == "1px", st
    page.evaluate("window.I18N.setLang('en')")
    page.wait_for_timeout(300)
    assert re.fullmatch(r"View \d+ .+", page.locator("#viecTiepTheoNut").inner_text().strip())
    assert not loi, loi


# ---------------------------------------------------------------- L4: dọn chi tiết
def test_the_kpi_khong_con_vach_trai_mau(mo_ux5a):  # noqa: F811
    """Phát hiện 6: ô KPI giữ ý nghĩa bằng chữ phụ, không bằng vạch màu 4 px bên trái."""
    page, api, loi = mo_ux5a("quan_tri", "others")
    r = page.evaluate("""() => { const ds = Array.from(document.querySelectorAll('.kpi-o')); 
        return { n: ds.length, vach: ds.map(e => getComputedStyle(e).borderLeftWidth).filter(w => w !== '1px') }; }""")
    assert r["n"] >= 1 and r["vach"] == [], r
    css = open(CSS, encoding="utf-8").read()
    assert not re.search(r"\.kpi-o\.is-[\w]+\s*\{[^}]*border-left", css)
    assert not loi, loi


def test_nut_hoi_cung_dong_voi_nhan_chia_clb_theo_loai(mo_ux5a):  # noqa: F811
    """Phát hiện 7: dấu «?» nằm cùng dòng với nhãn, không riêng một dòng dưới."""
    page, api, loi = mo_ux5a("quan_tri", "admin")
    page.evaluate("document.getElementById('mt2ChiaLoai').hidden = false")
    y = page.evaluate("""() => { const a = document.querySelector('#mt2ChiaLoai .mt2-cong-tac-ten').getBoundingClientRect(),
        b = document.querySelector('#mt2ChiaLoai .ux6-hoi-nut').getBoundingClientRect();
        return [a.top + a.height / 2, b.top + b.height / 2, b.left - a.right]; }""")
    assert abs(y[0] - y[1]) <= 4 and 0 <= y[2] <= 40, y
    page.click("#mt2ChiaLoai .ux6-hoi-nut")
    assert page.locator("#mt2GhiChu").is_visible()
    assert not loi, loi


def test_nut_tai_khoan_thanh_ben_la_nut_phu_tinh_khong_khoi_trang(mo_ux5a):  # noqa: F811
    """Phát hiện 9: «Tài khoản» không còn là khối trắng sáng nhất màn hình; vùng bấm vẫn ≥ 44 px."""
    page, api, loi = mo_ux5a("quan_tri")
    st = page.evaluate("""() => { const b = document.querySelector('#tkThanhBen .btn'); if (!b) return null;
        const c = getComputedStyle(b); return { bg: c.backgroundColor, cao: b.getBoundingClientRect().height }; }""")
    assert st and st["cao"] >= 44, st
    assert st["bg"] in ("rgba(0, 0, 0, 0)", "transparent") or st["bg"].startswith("rgba(255, 255, 255, 0."), st
    assert not loi, loi


def test_the_nhap_so_khong_du_dem_duoi_do_khung_rong(mo_ux5a):  # noqa: F811
    """Phát hiện 7: khoảng trống từ nội dung cuối tới mép dưới thẻ «1. Nhập sổ» ≤ 32 px (khung rỗng không giữ khoảng cách)."""
    page, api, loi = mo_ux5a("quan_tri", "pipeline")
    gap = page.evaluate("""() => { const p = document.getElementById('panelNhap'), pb = p.getBoundingClientRect().bottom;
        const cuoi = Array.from(p.querySelectorAll('*')).filter(e => e.checkVisibility() && e.getBoundingClientRect().height > 0)
          .map(e => e.getBoundingClientRect().bottom);
        return pb - Math.max(...cuoi); }""")
    assert gap <= 32, gap
    assert not loi, loi


# ---------------------------------------------------------------- L3b/L3c/L5: ngôn từ (tĩnh, không cần trình duyệt)
import json  # noqa: E402

I18N_JS = os.path.join(GOC, "i18n.js")
INDEX_HTML = os.path.join(GOC, "index.html")
RE_DONG = re.compile(r'^\s+([A-Za-z0-9_]+):\s*("(?:[^"\\]|\\.)*")\s*,?\s*(?:/\*.*\*/)?\s*$')


def _chuoi_i18n():
    """{'vi': {khoá: chuỗi}, 'en': {...}} đọc thẳng từ i18n.js (chỉ các dòng một chuỗi)."""
    kq, cur = {"vi": {}, "en": {}}, None
    for dong in open(I18N_JS, encoding="utf-8").read().splitlines():
        if re.match(r"^    vi: \{", dong):
            cur = "vi"
        elif re.match(r"^    en: \{", dong):
            cur = "en"
        m = RE_DONG.match(dong) if cur else None
        if m:
            try:
                kq[cur][m.group(1)] = json.loads(m.group(2))
            except ValueError:
                pass
    return kq


def _khoa_tieu_de_html():
    """Khoá data-i18n của mọi h1/h2/h3/summary/tab trong index.html."""
    h = open(INDEX_HTML, encoding="utf-8").read()
    khoa = [m.group(2) for m in re.finditer(r'<(h1|h2|h3|summary)\b[^>]*data-i18n="([^"]+)"', h)]
    khoa += [m.group(1) for m in re.finditer(r'<(?:button|a)\b[^>]*role="tab"[^>]*data-i18n="([^"]+)"', h)]
    return khoa


def test_tieu_de_tab_menu_la_danh_tu_khong_bat_dau_bang_xem():
    """L3b: tiêu đề/tab/summary không bắt đầu bằng «Xem »/«View » (sau số bước); chữ thừa đã gọt."""
    s = _chuoi_i18n()
    loi = []
    for lang, dong_tu in (("vi", ("Xem ",)), ("en", ("View ",))):
        for k in _khoa_tieu_de_html():
            v = re.sub(r"^\d+\.\s*", "", s[lang].get(k, ""))
            if v.startswith(dong_tu):
                loi.append((lang, k, v))
    assert not loi, loi


def test_nhan_tieu_de_da_gon_theo_bang_2b():
    s = _chuoi_i18n()
    mong = {
        "health_panel_title": ("2. Cảnh báo", "2. Warnings"),
        "gt_tieu_de": ("Tra cứu {person_l}", "Look up {person_l}"),
        "xuat_title": ("Xuất kết quả", "Export results"),
        "xuat_tuy_chon_khac": ("Tệp xuất khác", "Other export files"),
        "gt_hs_tieu_de": ("Tra cứu kết quả", "Look up results"),
        "ux5b_xem_chi_tiet": ("Chi tiết", "Details"),
        "admin_club_form_title": ("Thêm hoặc sửa {slot_sl}", None),     # Truong: GIỮ NGUYÊN
    }
    for k, (vi, en) in mong.items():
        assert s["vi"][k] == vi, (k, s["vi"][k])
        if en:
            assert s["en"][k] == en, (k, s["en"][k])


def test_vung_xoa_du_lieu_goi_dung_ten_hau_qua_va_tran_an_sao_luu():
    """L3c: «Làm lại từ đầu» → «Xoá dữ liệu» (tab + tiêu đề vùng); mô tả nói rõ có tự sao lưu; nút bỏ «toàn bộ»."""
    s = _chuoi_i18n()
    mong = {
        "ql_tab_du_lieu": ("Xoá dữ liệu", "Delete data"),
        "danger_zone_title": ("Xoá dữ liệu", "Delete data"),
        "btn_reset_students": ("Xoá {person_l}, giữ {slot_sl}", "Delete {person_pl}, keep {slot_pl}"),
        "btn_reset_all": ("Xoá tất cả dữ liệu", "Delete all data"),
    }
    for k, (vi, en) in mong.items():
        assert (s["vi"][k], s["en"][k]) == (vi, en), (k, s["vi"][k], s["en"][k])
    assert "tự sao lưu" in s["vi"]["danger_zone_desc"]
    assert "backup" in s["en"]["danger_zone_desc"].lower()
    for lang in ("vi", "en"):
        assert "Làm lại từ đầu" not in s[lang].values() and "Start over" not in s[lang].values()
    h = open(INDEX_HTML, encoding="utf-8").read()
    assert "Làm lại từ đầu" not in h


# ---------------------------------------------------------------- L5: rà chữ toàn phần mềm (audit TK1 §6.3, §6.4)
RECOVERY_HTML = os.path.join(GOC, "recovery.html")
DK_QT2_JS = os.path.join(GOC, "js", "dang_ky_quan_tri_2.js")
DONG_TU_DAU_TIEU_DE = {"vi": ("Xem ", "Chọn ", "Tải ", "Làm "), "en": ("View ", "Choose ", "Download ", "Select ")}


def test_khong_tieu_de_h1_h2_nao_bat_dau_bang_dong_tu_thua():
    """§6.4 quy tắc 1: tiêu đề = danh từ. Quét h1/h2 của index.html và h2 do JS dựng (ws_chon_title)."""
    h = open(INDEX_HTML, encoding="utf-8").read()
    khoa = [m.group(2) for m in re.finditer(r'<(h1|h2)\b[^>]*data-i18n="([^"]+)"', h)] + ["ws_chon_title"]
    s = _chuoi_i18n()
    loi = []
    for lang, dong_tu in DONG_TU_DAU_TIEU_DE.items():
        for k in khoa:
            v = re.sub(r"^\d+\.\s*", "", s[lang].get(k, ""))
            if v.startswith(dong_tu):
                loi.append((lang, k, v))
    assert not loi, loi


def test_chuoi_vi_khong_con_tu_file_va_nhan_6_3_da_doi():
    """§6.4 quy tắc 3 («tệp», không «file») + bảng §6.3 (khoá giữ nguyên, chỉ đổi chữ)."""
    s = _chuoi_i18n()
    co_file = [k for k, v in s["vi"].items() if re.search(r"\bfile\b", v, re.I)]
    assert not co_file, co_file
    mong = {
        "btn_reset_entry": ("Xoá phiếu của {person_l} này", "Clear this {person_l}'s entry"),
        "btn_wh_xoa_tat_ca": ("Xoá mọi điểm quyết tâm", "Delete all commitment points"),
        "btn_restore_backup": ("Khôi phục bản sao lưu gần nhất", "Restore the latest backup"),
        "btn_start_fresh": ("Bắt đầu dữ liệu mới", "Start with new data"),
        "ws_chon_title": ("Không gian làm việc", "Workspace"),
        "cb_duong_title": ("Cách làm việc", "Way of working"),
        "admin_tai_buoi_title": ("Theo {session_l}", None),
        "mt1_chon_nhom": ("Nhóm", "Group"),
        "nkhd_reset_data": ("Xoá tất cả dữ liệu", "Delete all data"),
        "recovery_kg_cach_tieu_de": ("Chọn một trong hai cách:", "Choose one of the two ways:"),
        "recovery_error_detail_label": ("Chi tiết kỹ thuật", "Technical details"),
        "recovery_error_detail_goi_y": ("Gửi cho người hỗ trợ nếu cần.", "Send to support if needed."),
    }
    for k, (vi, en) in mong.items():
        assert s["vi"][k] == vi, (k, s["vi"][k])
        if en:
            assert s["en"][k] == en, (k, s["en"][k])


def test_cong_dang_ky_dung_tep_va_tran_tieu_de_gon():
    t = open(DK_QT2_JS, encoding="utf-8").read()
    assert "Tải file mẫu" not in t and t.count("Tải tệp mẫu") == 2
    assert 'buoc(3, "Xem trước, kết quả"' in t


def test_man_phuc_hoi_khong_viet_hoa_nhan_manh_va_tach_goi_y_khoi_tieu_de():
    h = open(RECOVERY_HTML, encoding="utf-8").read()
    for tu in ("MỘT", "NGUYÊN", "KHÔNG bị mất"):
        assert tu not in h, tu
    assert 'data-i18n="recovery_error_detail_label">Chi tiết kỹ thuật</summary>' in h
    assert 'data-i18n="recovery_error_detail_goi_y"' in h


def test_thong_bao_loi_fa_noi_ro_sai_gi_khong_dung_khong_hop_le():
    """§6.4 quy tắc 5: câu đã nói rõ sai gì thì bỏ «không hợp lệ» / «isn't valid» (mã lỗi giữ nguyên)."""
    from i18n_errors import MESSAGES
    for ma in ("fa_loai_sai", "fa_diem_san_sai", "fa_toi_thieu_sai", "fa_suc_chua_phong_sai", "so_nhap_fa_loai_sai"):
        assert "không hợp lệ" not in MESSAGES[ma]["vi"], ma
        assert "isn't valid" not in MESSAGES[ma]["en"], ma
