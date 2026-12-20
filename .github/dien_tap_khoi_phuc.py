# -*- coding: utf-8 -*-
"""LT5: dien tap khoi phuc hang thang tu ban sao luu A6 (.github/workflows/sao-luu.yml).

Workflow .github/workflows/dien-tap-khoi-phuc.yml tai ban sao luu MOI NHAT, kiem sha256, giai ma, khoi phuc vao
Postgres sach, roi goi script nay de cham diem ban khoi phuc va in mot dong ket qua (Markdown) cho
docs/huong_dan/DIEN_TAP_KHOI_PHUC.md.

Dung:
  python .github/dien_tap_khoi_phuc.py --chon-ban artifacts.json          # in id + ten + ngay cua ban moi nhat con han
  python .github/dien_tap_khoi_phuc.py --dich-env DICH --ban sao-luu-2026-12-14 --giay-khoi-phuc 312 [--ghi TEP.md]
Ket noi qua psql (chuoi ket noi trong bien moi truong, khong tren dong lenh). Chi doc ban khoi phuc, khong ghi gi.

Truot (exit 1) khi: ban khoi phuc khong co bang public nao; co bang public chua bat RLS; audit_log mat trigger chi-them;
co ham SECURITY DEFINER thieu search_path rong; ban sao luu cu hon TUOI_TOI_DA ngay (lich sao luu hang tuan da hong).
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sao_luu_kiem import url_sang_pg  # noqa: E402

TUOI_TOI_DA = 8  # ngay: sao luu chay hang tuan, cho them 1 ngay
TEN_BAN = re.compile(r"^sao-luu-(\d{4}-\d{2}-\d{2})$")

KIEM = {
    "so_bang": "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace "
               "where n.nspname = 'public' and c.relkind in ('r', 'p')",
    "bang_tat_rls": "select coalesce(string_agg(c.relname, ' ' order by c.relname), '') from pg_class c "
                    "join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' "
                    "and not c.relrowsecurity",
    "audit_chi_them": "select count(*) from pg_trigger where tgrelid = 'public.audit_log'::regclass "
                      "and tgname in ('audit_log_no_update', 'audit_log_no_truncate')",
    "ham_thieu_search_path": "select coalesce(string_agg(n.nspname || '.' || p.proname, ' '), '') from pg_proc p "
                             "join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'app') "
                             "and p.prosecdef and not ('search_path=\"\"' = any (coalesce(p.proconfig, '{}')))",
    "tong_dong": "select coalesce(sum(n_live_tup), 0) from pg_stat_user_tables where schemaname = 'public'",
}


def chon_ban(artifacts, hom_nay=None):
    """Ban sao luu moi nhat con han trong danh sach artifact cua GitHub (`/actions/artifacts`). None neu khong co."""
    tot = []
    for a in artifacts:
        m = TEN_BAN.match(a.get("name", ""))
        if m and not a.get("expired"):
            tot.append((m.group(1), a.get("created_at", ""), a))
    if not tot:
        return None
    tot.sort(key=lambda x: (x[0], x[1]))
    return tot[-1][2]


def tuoi_ngay(ten_ban, hom_nay):
    m = TEN_BAN.match(ten_ban)
    if not m:
        raise ValueError("ten ban sao luu khong dung dang sao-luu-YYYY-MM-DD")
    return (hom_nay - dt.date.fromisoformat(m.group(1))).days


def _psql(pg, sql):
    r = subprocess.run(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql],
                       capture_output=True, text=True, env=dict(os.environ, **pg))
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip()[-500:])
    return r.stdout.strip()


def cham(pg):
    """Chay cac phep kiem tren ban khoi phuc; tra dict so lieu."""
    return {k: _psql(pg, sql) for k, sql in KIEM.items()}


def ket_luan(so, tuoi):
    """Danh sach loi (rong = dat)."""
    loi = []
    if int(so["so_bang"]) == 0:
        loi.append("khong co bang public nao")
    if so["bang_tat_rls"]:
        loi.append("bang chua bat RLS: " + so["bang_tat_rls"])
    if int(so["audit_chi_them"]) < 2:
        loi.append("audit_log mat trigger chi-them")
    if so["ham_thieu_search_path"]:
        loi.append("ham SECURITY DEFINER thieu search_path: " + so["ham_thieu_search_path"])
    if tuoi > TUOI_TOI_DA:
        loi.append("ban sao luu moi nhat da %d ngay (toi da %d)" % (tuoi, TUOI_TOI_DA))
    return loi


def dong_ket_qua(hom_nay, ban, tuoi, giay, so, loi):
    """Mot dong Markdown cho bang ket qua trong docs/huong_dan/DIEN_TAP_KHOI_PHUC.md."""
    kq = "DAT" if not loi else "TRUOT: " + "; ".join(loi)
    return "| %s | %s | %d | %d | %s | %s | %s |" % (
        hom_nay.isoformat(), ban, tuoi, giay, so["so_bang"], so["tong_dong"], kq.replace("|", "/"))


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--chon-ban", metavar="JSON", help="tep JSON tra ve tu GET /repos/{repo}/actions/artifacts")
    ap.add_argument("--dich-env", help="ten bien moi truong giu chuoi ket noi ban khoi phuc")
    ap.add_argument("--ban", help="ten artifact da khoi phuc (sao-luu-YYYY-MM-DD)")
    ap.add_argument("--giay-khoi-phuc", type=int, default=0, help="so giay tu luc tai ban toi khi khoi phuc xong (RTO)")
    ap.add_argument("--ghi", help="them dong ket qua vao cuoi tep Markdown nay")
    ap.add_argument("--hom-nay", help="YYYY-MM-DD (thu nghiem)")
    a = ap.parse_args(argv)
    hom_nay = dt.date.fromisoformat(a.hom_nay) if a.hom_nay else dt.datetime.now(dt.timezone.utc).date()
    if a.chon_ban:
        with open(a.chon_ban, encoding="utf-8") as f:
            ban = chon_ban(json.load(f).get("artifacts", []), hom_nay)
        if not ban:
            print("::error::Khong co ban sao luu sao-luu-* nao con han")
            return 1
        print("%s %s" % (ban["id"], ban["name"]))
        return 0
    if not a.dich_env or not a.ban:
        ap.error("can --dich-env va --ban")
    tuoi = tuoi_ngay(a.ban, hom_nay)
    so = cham(url_sang_pg(os.environ[a.dich_env]))
    loi = ket_luan(so, tuoi)
    dong = dong_ket_qua(hom_nay, a.ban, tuoi, a.giay_khoi_phuc, so, loi)
    print(dong)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("## Dien tap khoi phuc\n\nChep dong nay vao docs/huong_dan/DIEN_TAP_KHOI_PHUC.md:\n\n```\n%s\n```\n" % dong)
    if a.ghi:
        with open(a.ghi, "a", encoding="utf-8") as f:
            f.write(dong + "\n")
    for x in loi:
        print("::error::" + x)
    return 1 if loi else 0


if __name__ == "__main__":
    sys.exit(main())
