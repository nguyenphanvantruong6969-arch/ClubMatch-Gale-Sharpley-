# -*- coding: utf-8 -*-
"""AV1 PR B (ASVS 2.4.1, 5.2.4, 6.3.7, 7.4.5): hạn mức tệp, báo cấp lại mã, đóng phiên bởi quản trị, trần nhịp thao tác."""
from test_w2_rls import ORG1, U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_w4_rls import W, beh, code, js, start, du_lieu_w4  # noqa: F401
from test_w4_l3 import QM, du_lieu_l3  # noqa: F401

DUONG = "(:'aid' || '/%s/' || %%s || '.mp4')" % QM
THEM = ("insert into public.media_object (path, attempt_id, size_bytes, mime) "
        "select " + DUONG + ", :'aid'::uuid, %s, 'video/mp4' from generate_series(1, %s) g;\n")


# Mỗi tệp một câu khác nhau (câu nào cũng tính); `THEM` ở trên là làm lại nhiều lần cùng một câu.
KHAC = ("insert into public.media_object (path, attempt_id, size_bytes, mime) "
        "select :'aid' || '/' || gen_random_uuid() || '/t.mp4', :'aid'::uuid, %s, 'video/mp4' from generate_series(1, %s) g;\n")
HOI_KHAC = "select public.media_giu_cho(:'aid' || '/' || gen_random_uuid() || '/t.mp4', %s);\n"


def _dong(pg, actor, sql):  # noqa: F811
    rc, out, err = beh(pg, actor, sql)
    assert rc == 0, err
    return out


def test_han_muc_so_tep(pg):  # noqa: F811
    out = _dong(pg, "s1", start("CHM") + KHAC % (10, 29) + HOI_KHAC % 10 + KHAC % (10, 1) + HOI_KHAC % 10)
    assert out[-2:] == ["t", "f"], out
    rc, _, err = beh(pg, "s1", start("CHM") + KHAC % (10, 31))
    assert rc != 0 and "media_het_han_muc" in err


def test_lam_lai_cung_mot_cau_chi_tinh_mot_lan(pg):  # noqa: F811
    """Năm lần quay lại video 30 MB cho một câu chiếm một chỗ: vẫn đủ chỗ cho chín câu khác, câu thứ mười một thì hết."""
    out = _dong(pg, "s1", start("CHM") + THEM % ("'t' || g", 31457280, 5) + KHAC % (31457280, 8) + HOI_KHAC % 31457280
                + KHAC % (31457280, 1) + HOI_KHAC % 31457280)
    assert out[-2:] == ["t", "f"], out


def test_thay_tep_mai_tren_mot_cau_van_dung_o_tran_rong(pg):  # noqa: F811
    out = _dong(pg, "s1", start("CHM") + THEM % ("'t' || g", 31457280, 35) + "select public.media_giu_cho(" + DUONG % "'x'"
                + ", 31457280);\n")
    assert out[-1] == "f", out
    rc, _, err = beh(pg, "s1", start("CHM") + THEM % ("'t' || g", 31457280, 36))
    assert rc != 0 and "media_het_han_muc" in err


def test_muoi_lan_tai_hong_khong_lam_mat_luot(pg):  # noqa: F811
    """Mạng chập chờn: mười lượt xin tải 30 MB không xác nhận, lượt thứ mười một vẫn được và ghi sổ được."""
    giu = "select count(*) filter (where public.media_giu_cho(" + DUONG % "'g' || g" + ", 31457280)) from generate_series(1, 10) g;\n"
    mot_mot = "select public.media_giu_cho(" + DUONG % "'x'" + ", 31457280);\n"
    out = _dong(pg, "s1", start("CHM") + giu + mot_mot + THEM % ("'x' || left(g::text, 0)", 31457280, 1)
                + "select count(*) from public.media_object;\n")
    assert out[-3:-1] == ["10", "t"] and out[-1] == "1", out


def test_cho_chua_xac_nhan_co_tran_rieng(pg):  # noqa: F811
    giu = "select count(*) filter (where public.media_giu_cho(" + DUONG % "'g' || g" + ", 31457280)) from generate_series(1, 35) g;\n"
    lai = "select public.media_giu_cho(" + DUONG % "'g1'" + ", 31457280);\n"
    out = _dong(pg, "s1", start("CHM") + giu + lai)
    assert out[-2:] == ["34", "t"], out


def test_han_muc_dung_luong(pg):  # noqa: F811
    rc, _, err = beh(pg, "s1", start("CHM") + KHAC % (31457280, 11))
    assert rc != 0 and "media_het_han_muc" in err


def test_cap_lai_ma_bao_mot_lan_cho_tai_khoan_da_nhan(pg):  # noqa: F811
    tep = ("insert into public.roster_entry (org_id, email, student_code, claimed_by) values ('%s', 'av1@t.test', 'AV1X', '%s'); "
           % (ORG1, U["s1"]))
    ma = ("insert into public.ma_dang_nhap (org_id, roster_id, ma_bam, goi_y, trang_thai, thu_hoi_luc) "
          "select org_id, id, sha256('%s'::bytea), 'AAAA', 'da_thu_hoi', now() from public.roster_entry where student_code = 'AV1X'; ")
    dem = "select count(*) from public.notification where kind = 'cap_lai_ma' and user_id = '%s'; " % U["s1"]
    rc, out, err = pg.psql("begin; " + tep + ma % "a" + dem + ma % "b" + dem + "rollback;")
    assert rc == 0, err
    assert [d for d in out.splitlines() if d.strip()] == ["0", "1"], out


def test_dong_phien_theo_vai_va_pham_vi(pg):  # noqa: F811
    ph = ("insert into neon_auth.session (\"userId\", token, \"expiresAt\", \"updatedAt\") "
          "select u, gen_random_uuid()::text, now() + interval '1 day', now() from unnest(array['%s','%s','%s']::uuid[]) u; "
          % (U["s1"], U["s2"], U["a1"]))
    toi = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; "
    goi = "select public.dong_phien_truong('%s', 'ca_truong')::text; "
    dem = "select count(*) from neon_auth.session where \"userId\" = any (array['%s','%s','%s']::uuid[]); " % (U["s1"], U["s2"], U["a1"])
    rc, out, err = pg.psql("begin; " + ph + toi % U["s1"] + goi % ORG1 + toi % U["a1"] + goi % ORG1 + dem + "rollback;")
    assert rc == 0, err
    dong = [d for d in out.splitlines() if d.strip()]
    assert code(js(dong[0])) == "khong_du_quyen"
    assert js(dong[1])["ok"] is True
    # Quản trị bấm không tự đăng xuất; hai học sinh bị đóng phiên.
    assert dong[2] == "1", out


def test_tran_nhip_chan_o_lan_thu_61(pg):  # noqa: F811
    them = ("insert into public.push_subscription (user_id, endpoint, p256dh, auth) "
            "select '%s', 'https://fcm.googleapis.com/x/' || g, repeat('a', 87), repeat('b', 22) from generate_series(%%s) g; " % U["s1"])
    con = "select public.nhip_con('push_subscription'); "
    out = _dong(pg, "s1", them % "1, 59" + con + them % "60, 60" + con)
    assert out[-2:] == ["t", "f"], out
    rc, _, err = beh(pg, "s1", them % "1, 61")
    assert rc != 0 and "qua_nhip" in err


def test_vai_nguoi_dung_khong_doc_bang_dem(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("s1", "select * from app.dem_nhip;")
    assert rc != 0


def test_dong_phien_khong_cham_quan_tri_nen_tang_va_nguoi_o_truong_khac(pg):  # noqa: F811
    ph = ("insert into neon_auth.session (\"userId\", token, \"expiresAt\", \"updatedAt\") "
          "select u, gen_random_uuid()::text, now() + interval '1 day', now() from unnest(array['%s','%s']::uuid[]) u; " % (U["s1"], U["s2"]))
    # s1 thành quản trị nền tảng; s2 còn đang hoạt động ở một trường khác.
    dat = ("insert into public.platform_admin (user_id) values ('%s'); "
           "insert into public.organization (id, name, slug, status) values ('00000000-0000-4000-8000-0000000000ee', 'K', 'av1-k', 'active'); "
           "insert into public.membership (org_id, user_id, role, status) values ('00000000-0000-4000-8000-0000000000ee', '%s', 'student', 'active'); "
           % (U["s1"], U["s2"]))
    toi = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; " % U["a1"]
    mot = "select public.dong_phien_truong('%s', 'mot_nguoi', (select email from neon_auth.\"user\" where id = '%s'))::text; "
    ca = "select public.dong_phien_truong('%s', 'ca_truong')::text; " % ORG1
    dem = "select count(*) from neon_auth.session where \"userId\" = any (array['%s','%s']::uuid[]); " % (U["s1"], U["s2"])
    rc, out, err = pg.psql("begin; " + ph + dat + toi + mot % (ORG1, U["s1"]) + mot % (ORG1, U["s2"]) + ca + dem + "rollback;")
    assert rc == 0, err
    dong = [d for d in out.splitlines() if d.strip()]
    assert [code(js(dong[0])), code(js(dong[1]))] == ["phien_khong_dong_duoc"] * 2
    assert dong[3] == "2", out


def test_dong_phien_doi_pham_vi_ro_rang(pg):  # noqa: F811
    toi = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; " % U["a1"]
    goi = "select public.dong_phien_truong('" + ORG1 + "', %s)::text; "
    rc, out, err = pg.psql("begin; " + toi + goi % "'mot_nguoi'" + goi % "'mot_nguoi', '  '" + goi % "'ca_truong', 'a@b.test'"
                           + goi % "null" + "rollback;")
    assert rc == 0, err
    assert [code(js(d)) for d in out.splitlines() if d.strip()] == ["du_lieu_sai"] * 4, out


def test_xac_nhan_qua_han_muc_bi_trigger_chan(pg):  # noqa: F811
    """`media_xac_nhan` (15.4.2) ghi qua trigger hạn mức: quá hạn mức thì báo `media_het_han_muc`, web đổi thành mã riêng."""
    goi = "select public.media_xac_nhan(:'aid' || '/%s/x.mp4', :'aid'::uuid, 31457280, 'video/mp4');\n" % QM
    out = _dong(pg, "s1", start("CHM") + KHAC % (31457280, 9) + goi)
    assert out[-1] == "t", out
    rc, _, err = beh(pg, "s1", start("CHM") + KHAC % (31457280, 10) + goi)
    assert rc != 0 and "media_het_han_muc" in err

