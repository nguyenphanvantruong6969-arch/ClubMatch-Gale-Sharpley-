# -*- coding: utf-8 -*-
"""QM2: policy đọc club mới và hàm dem_cho cho ĐÚNG các dòng như cách cũ.

Cùng mẫu GL9: trong một giao dịch bị huỷ, đọc dưới policy sau migration, dựng lại policy cũ (chép từ W3), đọc lại, so
theo từng vai và từng tình huống. Dữ liệu MÔ PHỎNG (fixture W2 + W3). Chỉ chạy được khi có Postgres.
"""
import pytest

from test_gl9_rls_tuong_duong import ACTORS, TINH_HUONG, _vai
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401  (du_lieu_w3: autouse)

CU = """
drop policy club_select on public.club;
create policy club_select on public.club for select to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(id)
         or (approved and public.term_readable(term_id) and public.phase_rank(public.term_phase(term_id)) >= 2));
"""
THEM = {
    "hoc_ky_chua_mo": "update public.term set phase = 'SETUP';",
    "hoc_ky_dang_mo": "update public.term set phase = 'OPEN';",
    "clb_chua_duyet": "update public.club set approved = false;",
}
TAT_CA = dict(TINH_HUONG, **THEM)

DOC_CLB = "select coalesce(string_agg(id::text, ',' order by id), '') from public.club;"
# Trang web chỉ đếm câu lạc bộ đã duyệt: view cũ lọc theo danh sách đó, hàm mới tự lọc.
DEM_CU = """select coalesce(string_agg(d.club_id || ':' || d.chosen || ':' || coalesce(d.capacity, -1), ',' order by d.club_id), '')
  from public.club_demand d join public.club c on c.id = d.club_id where c.approved;"""
DEM_MOI = """select coalesce(string_agg(d.club_id || ':' || d.chosen || ':' || coalesce(d.capacity, -1), ',' order by d.club_id), '')
  from (select id from public.term) t cross join lateral public.dem_cho(t.id) d;"""


def _doc(pg, truoc, actor, sql, cu=False):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s %s %s rollback;" % (truoc, CU if cu else "", _vai(actor), sql))
    if rc != 0:
        assert "permission denied" in err, err
        return "tu_choi"
    return out


@pytest.mark.parametrize("tinh_huong", list(TAT_CA))
def test_club_select_moi_cho_dung_cac_dong_nhu_cu(pg, tinh_huong):  # noqa: F811
    for actor in ACTORS:
        moi = _doc(pg, TAT_CA[tinh_huong], actor, DOC_CLB)
        cu = _doc(pg, TAT_CA[tinh_huong], actor, DOC_CLB, cu=True)
        assert moi == cu, "%s / %s: moi=%s cu=%s" % (tinh_huong, actor, moi, cu)


@pytest.mark.parametrize("tinh_huong", list(TAT_CA))
def test_dem_cho_bang_view_cu(pg, tinh_huong):  # noqa: F811
    for actor in ACTORS:
        if actor == "anon":
            continue
        moi = _doc(pg, TAT_CA[tinh_huong], actor, DEM_MOI)
        cu = _doc(pg, TAT_CA[tinh_huong], actor, DEM_CU)
        assert moi == cu, "%s / %s: moi=%s cu=%s" % (tinh_huong, actor, moi, cu)


def test_khach_khong_goi_duoc_dem_cho(pg):  # noqa: F811
    assert _doc(pg, "", "anon", "select * from public.dem_cho(gen_random_uuid());") == "tu_choi"


def test_bo_so_co_du_lieu_va_bat_duoc_sai_khac(pg):  # noqa: F811
    """Chống đỗ rỗng: có vai đọc được, có vai không, và một policy nới quyền thì bộ so thấy khác."""
    mo = "update public.term set phase = 'OPEN';"
    assert _doc(pg, mo, "a1", DOC_CLB) != ""
    assert _doc(pg, mo, "a1", DEM_MOI) != ""
    assert _doc(pg, mo, "o1", DOC_CLB) == ""
    ho = "drop policy club_select on public.club; create policy club_select on public.club for select to authenticated using (true);"
    assert _doc(pg, mo + ho, "o1", DOC_CLB) != ""
