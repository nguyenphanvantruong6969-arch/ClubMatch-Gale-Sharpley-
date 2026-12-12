# -*- coding: utf-8 -*-
"""W3 L4: luu_dang_ky (nguyen tu, qua RLS cua chinh hoc sinh), tien_do_dang_ky (chi dem), nhac_dang_ky (thong bao trong ung dung).

Dung fixture cua tests/test_w3_rls.py: hoc ky OPEN `TO` (O1) co 2 ngay d1 (F1 Tu do, L1, L2, S1 Tuyen chon da duyet, SU chua duyet) va d2 (F2).
s1, s2 da nop; s4 co ban nhap; s5 chua dang ky. s3 thuoc O2.
"""
import json

from test_w2_rls import U, pg  # noqa: F401
from test_w3_rls import G, _sub, du_lieu_w3  # noqa: F401


def _goi(pg, actor, ngay, nop, term="TO", truoc=""):  # noqa: F811
    body = "select public.luu_dang_ky('%s', '%s'::jsonb, %s)::text;" % (G[term], json.dumps(ngay), "true" if nop else "false")
    rc, out, err = pg.as_actor(actor, truoc + body)
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _ngay(d1=None, d2=None, **kw):
    ra = []
    if d1 is not None:
        ra.append({"day_id": G["d1"], "clubs": [G[c] for c in d1], "medals": kw.get("m1", {}) and {G[k]: v for k, v in kw["m1"].items()}, "is_default": kw.get("df", True)})
    if d2 is not None:
        ra.append({"day_id": G["d2"], "clubs": [G[c] for c in d2], "medals": {}, "is_default": True})
    return ra


def test_luu_nhap_roi_nop_va_doi_y(pg):  # noqa: F811
    ngay = _ngay(["L1", "F1", "L2"], ["F2"], m1={"L1": "GOLD", "L2": "SILVER"})
    kq = _goi(pg, "s5", ngay, False)
    assert kq["ok"] and kq["data"]["status"] == "draft"
    dem = "select count(*) from public.preference p join public.registration r on r.id = p.registration_id join public.membership m on m.id = r.membership_id where m.user_id = '%s';" % U["s5"]
    rc, out, err = pg.as_actor("s5", _call_then(ngay, False) + dem)
    assert rc == 0, err
    assert out.splitlines()[-1] == "4"          # 3 + 1 nguyen vong


def _call_then(ngay, nop, term="TO"):
    return "select public.luu_dang_ky('%s', '%s'::jsonb, %s); " % (G[term], json.dumps(ngay), "true" if nop else "false")


def test_nop_thieu_ngay_bi_tu_choi_bang_tieng_viet_co_tham_so(pg):  # noqa: F811
    kq = _goi(pg, "s5", _ngay(["L1"]), True)
    assert not kq["ok"] and kq["errors"][0]["code"] == "ngay_chua_chon" and kq["errors"][0]["params"]["ngay"] == "T3"


def test_nop_day_du_thanh_cong_va_sua_duoc_den_khi_dong(pg):  # noqa: F811
    ngay = _ngay(["L1", "L2"], ["F2"], m1={"L2": "GOLD", "L1": "SILVER"}, df=False)
    kq = _goi(pg, "s5", ngay, True)
    assert kq["ok"] and kq["data"]["status"] == "submitted"
    # nop roi van sua duoc (khi OPEN) va van la "da nop" neu luu lai khong bam Nop
    rc, out, err = pg.as_actor("s5", _call_then(ngay, True) + _call_then(_ngay(["L2", "L1"], ["F2"]), False)
                               + "select r.status from public.registration r join public.membership m on m.id = r.membership_id where m.user_id = '%s' and r.term_id = '%s';" % (U["s5"], G["TO"]))
    assert rc == 0, err
    assert out.splitlines()[-1] == "submitted"


def test_huy_chuong_dat_len_clb_tu_do_bi_RLS_chan_va_khong_ghi_gi(pg):  # noqa: F811
    ngay = _ngay(["F1", "L1"], ["F2"], m1={"F1": "GOLD"})
    kq = _goi(pg, "s5", ngay, False)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"


def test_hai_huy_chuong_cung_loai_cung_ngay_bi_tu_choi(pg):  # noqa: F811
    kq = _goi(pg, "s5", _ngay(["L1", "L2"], ["F2"], m1={"L1": "GOLD", "L2": "GOLD"}), False)
    assert not kq["ok"] and kq["errors"][0]["code"] == "du_lieu_sai"


def test_clb_chua_duyet_va_clb_ngay_khac_bi_tu_choi(pg):  # noqa: F811
    assert _goi(pg, "s5", _ngay(["SU"]), False)["errors"][0]["code"] == "khong_du_quyen"
    assert _goi(pg, "s5", _ngay(["F2"]), False)["errors"][0]["code"] == "du_lieu_sai"        # F2 thuoc buoi d2, khong thuoc d1


def test_khong_phai_hoc_sinh_hoac_khong_phai_OPEN(pg):  # noqa: F811
    assert _goi(pg, "s3", _ngay(["L1"]), False)["errors"][0]["code"] in ("khong_tim_thay", "khong_phai_hoc_sinh")   # HS truong khac: khong thay hoc ky
    assert _goi(pg, "c1", _ngay(["L1"]), False)["errors"][0]["code"] == "khong_phai_hoc_sinh"   # giao vien
    kq = _goi(pg, "s5", [{"day_id": G["dC"], "clubs": [G["LC"]], "medals": {}}], False, term="TC")
    assert kq["errors"][0]["code"] == "chua_mo_dang_ky"


def test_hoc_sinh_khong_ghi_de_dang_ky_cua_nguoi_khac(pg):  # noqa: F811
    # s1 luu lai: chi dong cua s1 doi, dong cua s2 khong dung toi
    rc, out, err = pg.as_actor("s1", _call_then(_ngay(["L2"], ["F2"]), False)
                               + "select count(*) from public.preference where registration_id = '%s';" % G["r2"])
    assert rc == 0, err
    assert out.splitlines()[-1] == "0"           # s1 khong doc duoc dong cua s2 (RLS), va s2 khong bi xoa:
    rc, out, _ = pg.psql("select count(*) from public.preference where registration_id = '%s';" % G["r2"])
    assert out == "2"


def test_tien_do_chi_dem_va_chi_admin(pg):  # noqa: F811
    rc, out, err = pg.as_actor("a1", "select public.tien_do_dang_ky('%s')::text;" % G["TO"])
    assert rc == 0, err
    kq = json.loads(out.splitlines()[-1])
    assert kq["ok"]
    tong = {k: sum(r[k] for r in kq["data"]["lop"]) for k in ("da_nop", "nhap", "chua_bat_dau", "tong")}
    assert tong["da_nop"] == 2 and tong["nhap"] == 1 and tong["tong"] == tong["da_nop"] + tong["nhap"] + tong["chua_bat_dau"] >= 4
    assert set(kq["data"]["lop"][0]) == {"lop", "da_nop", "nhap", "chua_bat_dau", "tong"}   # khong co hang nguyen vong
    for actor in ("s1", "c1", "a2", "p1"):
        rc, out, err = pg.as_actor(actor, "select public.tien_do_dang_ky('%s')::text;" % G["TO"])
        assert rc == 0 and json.loads(out.splitlines()[-1])["errors"][0]["code"] == "khong_du_quyen", actor


def test_nhac_chi_cho_hs_chua_nop_mot_lan_moi_24_gio_va_chi_admin(pg):  # noqa: F811
    call = "select public.nhac_dang_ky('%s')::text;" % G["TO"]
    rc, out, err = pg.as_actor("a1", call + call + "reset role; select count(*) from public.notification where kind = 'nhac_dang_ky';")
    assert rc == 0, err
    dong = out.splitlines()
    k1, k2 = json.loads(dong[-3]), json.loads(dong[-2])
    assert k1["ok"] and k1["data"]["da_nhac"] >= 2          # s4 (nhap) va s5 chua nop; s1, s2 da nop
    assert k2["data"]["da_nhac"] == 0                        # lan hai trong 24 gio: khong nhac lai
    assert dong[-1] == str(k1["data"]["da_nhac"])
    rc, out, _ = pg.as_actor("a1", call + "reset role; select string_agg(user_id::text, ',') from public.notification where kind = 'nhac_dang_ky';")
    ds = out.splitlines()[-1]
    assert U["s1"] not in ds and U["s2"] not in ds and U["s4"] in ds
    for actor in ("s4", "c1", "a2"):
        rc, out, _ = pg.as_actor(actor, call)
        assert json.loads(out.splitlines()[-1])["errors"][0]["code"] == "khong_du_quyen", actor
    rc, out, _ = pg.as_actor("a1", "select public.nhac_dang_ky('%s')::text;" % G["TC"])
    assert json.loads(out.splitlines()[-1])["errors"][0]["code"] == "chua_mo_dang_ky"


def test_phieu_da_nop_hien_cho_admin_dung_hang_va_huy_chuong_cho_xuat_so_nhap(pg):  # noqa: F811
    """Dong dang ky -> xuat: admin doc duoc phieu vua nop voi dung hang va huy chuong (nguon cua Tai So nhap)."""
    ngay = _ngay(["L2", "L1"], ["F2"], m1={"L2": "GOLD", "L1": "SILVER"}, df=False)
    sql = ("select public.luu_dang_ky('%s', '%s'::jsonb, true); " % (G["TO"], json.dumps(ngay))
           + "reset role; set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; " % U["a1"]
           + "select string_agg(c.name || ':' || p.rank || ':' || coalesce(m.medal, '-'), ',' order by p.day_id, p.rank) "
             "from public.registration r join public.membership mb on mb.id = r.membership_id "
             "join public.preference p on p.registration_id = r.id join public.club c on c.id = p.club_id "
             "left join public.medal m on m.registration_id = r.id and m.club_id = p.club_id "
             "where mb.user_id = '%s' and r.status = 'submitted';" % U["s5"])
    rc, out, err = pg.as_actor("s5", sql)
    assert rc == 0, err
    assert out.splitlines()[-1] == "L2:1:GOLD,L1:2:SILVER,F2:1:-"


def test_phieu_da_nop_khong_the_bi_sua_thanh_thieu_buoi_qua_luu_nhap(pg):  # noqa: F811
    day_du = _ngay(["L1"], ["F2"])
    sql = ("select public.luu_dang_ky('%s', '%s'::jsonb, true); " % (G["TO"], json.dumps(day_du))
           + "select public.luu_dang_ky('%s', '%s'::jsonb, false)::text; " % (G["TO"], json.dumps(_ngay(["L1"])))
           + "select count(*) from public.preference p join public.registration r on r.id = p.registration_id join public.membership m on m.id = r.membership_id where m.user_id = '%s';" % U["s5"])
    rc, out, err = pg.as_actor("s5", sql)
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[-2])["errors"][0]["code"] == "ngay_chua_chon"
    assert dong[-1] == "2"          # phieu cu con nguyen
