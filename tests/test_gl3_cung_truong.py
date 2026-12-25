"""GL3: trong CÙNG một trường, người không có quyền không đọc và không sửa được dữ liệu riêng của học sinh `s1`.

BM2 quét người trường A trên dữ liệu trường B. Tệp này dùng lại bộ sinh lời gọi của BM2 cho trường hợp mở thử với một
lớp: mọi người cùng trường A. Người thử: `s2` (bạn cùng trường), `p2` (phụ huynh CHƯA xác minh của s2), `x1` (quản trị
CHỜ duyệt), `c1` (vai phụ trách CLB nhưng không phụ trách CLB nào).
Dữ liệu riêng của s1 mang dấu `RIENGS1`; hạt giống của học kỳ chưa công bố là HAT_KIN. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

import test_bm2_quet_definer as bm2
from test_bm2_quet_definer import ham  # noqa: F401
from test_w2_rls import ORG1, U, pg  # noqa: F401

DAU = "RIENGS1"
HAT_KIN = 555_444_333
A = bm2.ids(1)
LAN_THU = ("s2", "p2", "x1", "c1")

CHUAN_BI = """
set session_replication_role = replica;
update public.profile set full_name = '%(dau)s ten' where user_id = '%(user_hs)s';
update public.roster_entry set full_name = '%(dau)s ds', email = lower('%(dau)s@t.test') where id = '%(roster)s';
update public.appeal set noi_dung = '%(dau)s khieu nai' where membership_id = '%(ms)s';
update public.answer set response = '{"chon": "%(dau)s"}' where attempt_id = '%(attempt)s';
update public.attempt set flags = '{"x": "%(dau)s"}' where id = '%(attempt)s';
update public.notification set payload = '{"x": "%(dau)s"}' where user_id = '%(user_hs)s';
update public.term_lottery set seed = %(hat)s where term_id = '%(term_mo)s';
set session_replication_role = origin;
create or replace function bm2_kiem.dau_van_tay_s1() returns text language plpgsql security definer set search_path = '' as $f$
declare r record; v text := ''; d text; dk text[];
begin
  for r in select c.relname, array_agg(a.attname::text) cot from pg_catalog.pg_class c
           join pg_catalog.pg_namespace n on n.oid = c.relnamespace
           join pg_catalog.pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
           where n.nspname = 'public' and c.relkind = 'r' group by c.relname order by c.relname loop
    dk := '{}';
    if 'membership_id' = any (r.cot) then dk := dk || format('t.membership_id = %%L', '%(ms)s'); end if;
    if 'user_id' = any (r.cot) then dk := dk || format('t.user_id = %%L', '%(user_hs)s'); end if;
    if 'student_user_id' = any (r.cot) then dk := dk || format('t.student_user_id = %%L', '%(user_hs)s'); end if;
    if 'registration_id' = any (r.cot) then dk := dk || format('t.registration_id = %%L', '%(reg)s'); end if;
    if 'attempt_id' = any (r.cot) then dk := dk || format('t.attempt_id = %%L', '%(attempt)s'); end if;
    if r.relname in ('membership', 'attempt', 'registration', 'roster_entry') then
      dk := dk || format('t.id in (%%L, %%L, %%L, %%L)', '%(ms)s', '%(attempt)s', '%(reg)s', '%(roster)s'); end if;
    if cardinality(dk) = 0 then continue; end if;
    execute format('select coalesce(string_agg(t::text, %%L order by t::text), %%L) from public.%%I t where %%s',
                   '|', '', r.relname, array_to_string(dk, ' or ')) into d;
    v := v || r.relname || ':' || d || ';';
  end loop;
  return md5(v);
end $f$;
revoke all on function bm2_kiem.dau_van_tay_s1() from public;
grant execute on function bm2_kiem.dau_van_tay_s1() to authenticated;
""" % dict(A, dau=DAU, hat=HAT_KIN)

# Như bm2_kiem.goi nhưng so dấu vân tay của riêng s1.
GOI = bm2.HO_TRO[bm2.HO_TRO.index("create or replace function bm2_kiem.goi("):].replace(
    "bm2_kiem.goi(", "bm2_kiem.goi_s1(").replace("bm2_kiem.dau_van_tay_b(p_org_b)", "bm2_kiem.dau_van_tay_s1()")
# Mỗi lời gọi đều bị huỷ, nên dấu vân tay "trước" không đổi: chỉ tính một lần.
_TRUOC = "      truoc := bm2_kiem.dau_van_tay_s1();\n"
assert GOI.count(_TRUOC) == 1 and GOI.count("  foreach c in array") == 1
GOI = GOI.replace(_TRUOC, "").replace("  foreach c in array", _TRUOC + "  foreach c in array")


@pytest.fixture(scope="module")
def truong_a(pg):  # noqa: F811
    seed = "set session_replication_role = replica;\n%s%sset session_replication_role = origin;" % (
        bm2._hat_du_lieu(1), bm2._hat_du_lieu(2))
    for sql, mig in ((seed, False), (bm2.HO_TRO, True), (CHUAN_BI, True), (GOI, True)):
        rc, _, err = pg.psql(sql, migration=mig)
        assert rc == 0, err
    return pg


def _goi(pg, actor, cau):  # noqa: F811
    mang = "array[%s]::text[]" % ", ".join("$q$%s$q$" % c for c in cau)
    rc, out, err = pg.psql("select bm2_kiem.goi_s1('%s', '%s', %s)::text;" % (U[actor], ORG1, mang), migration=True)
    assert rc == 0, err[-2000:]
    return json.loads(out.splitlines()[-1])


def _ro(kq, bo=""):
    rieng = {A[k] for k in ("ms", "user_hs", "reg", "attempt", "plc", "roster")} - bm2._ids_trong(bo)
    return DAU in kq or DAU.lower() in kq or str(HAT_KIN) in kq or "AAAAAAA2" in kq or bool(bm2._ids_trong(kq) & rieng)


@pytest.mark.parametrize("actor", LAN_THU)
def test_cung_truong_khong_doc_khong_sua_du_lieu_rieng(truong_a, ham, actor):  # noqa: F811
    cau, nguon = [], []
    for h in ham:
        if h["tra"] == "trigger" or not h["auth"] or h["ten"] in bm2.KHONG_GOI:
            continue
        for bo in bm2._to_hop([tuple(a) for a in h["args"]], A) or []:
            cau.append(bm2._cau_goi(h, bo))
            nguon.append("%s(%s)" % (h["ten"], ", ".join(bo)))
    kq = _goi(truong_a, actor, cau)
    assert len(kq) == len(cau) > 500
    ro = ["%s -> %s" % (n, r["kq"][:300]) for n, r in zip(nguon, kq) if _ro(r.get("kq") or "", n)]
    doi = [n for n, r in zip(nguon, kq) if r.get("doi")]
    assert not ro, "%s đọc được dữ liệu riêng của s1:\n" % actor + "\n".join(ro[:40])
    assert not doi, "%s sửa được dữ liệu của s1:\n" % actor + "\n".join(doi[:40])


@pytest.mark.parametrize("actor", LAN_THU)
def test_cung_truong_doc_thang_bang(truong_a, actor):
    """Đọc thẳng mọi bảng public (đường Data API): RLS không trả dòng nào có dữ liệu riêng của s1."""
    rc, out, err = truong_a.psql("select string_agg(relname, ' ' order by relname) from pg_class where relkind = 'r' "
                                 "and relnamespace = 'public'::regnamespace;", migration=True)
    assert rc == 0, err
    bang = out.split()
    assert len(bang) > 60
    kq = _goi(truong_a, actor, ["select coalesce(jsonb_agg(to_jsonb(t))::text, '[]') from public.%s t" % b for b in bang])
    ro = ["%s -> %s" % (b, r["kq"][:300]) for b, r in zip(bang, kq) if _ro(r.get("kq") or "")]
    assert not ro, "%s đọc được dòng riêng của s1:\n" % actor + "\n".join(ro)


def test_bo_quet_thay_du_lieu_khi_co_quyen(truong_a):
    """Tự kiểm: chính s1 và quản trị trường đọc được dấu riêng, nên kết quả sạch ở trên là nhờ kiểm quyền."""
    cau = ["select coalesce(jsonb_agg(to_jsonb(t))::text, '[]') from public.profile t",
           "update public.profile set full_name = 'x' where user_id = '%s' returning full_name" % A["user_hs"]]
    s1 = _goi(truong_a, "s1", cau)
    assert _ro(s1[0]["kq"]) and s1[1].get("doi") is True, s1
    assert _ro(_goi(truong_a, "a1", cau[:1])[0]["kq"])
