"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { docTrangThai, type TrangThai } from "@/lib/auth/trang_cua_toi";
import ChuCoDinh from "./ChuCoDinh";

// Đầu trang (màn rộng) và menu (màn hẹp) cùng hỏi một lần cho mỗi trang.
let lanHoi: { khoa: string; hua: Promise<unknown> } | null = null;
function hoiPhien(locale: string, pathname: string): Promise<unknown> {
  const khoa = `${locale}|${pathname}`;
  if (lanHoi?.khoa !== khoa) {
    lanHoi = {
      khoa,
      hua: fetch(`/api/auth/toi?locale=${locale}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    };
  }
  return lanHoi.hua;
}

/**
 * Lối vào tài khoản ở đầu trang: "Đăng nhập" khi chưa đăng nhập; "Trang của tôi" và "Đăng xuất" khi đã đăng nhập.
 * Mặc định hiện "Đăng nhập" (đa số người xem trang công khai), rồi hỏi `/api/auth/toi` sau khi trang đã hiện.
 */
export default function TaiKhoanNav({ kieu }: { kieu: "dau" | "menu" }) {
  const locale = useLocale();
  const pathname = usePathname();
  const [tt, setTt] = useState<TrangThai>({ dangNhap: false });

  useEffect(() => {
    let huy = false;
    hoiPhien(locale, pathname).then((b) => {
      if (!huy) setTt(docTrangThai(b));
    });
    return () => {
      huy = true;
    };
  }, [locale, pathname]);

  const lop = kieu === "dau" ? "account-nav" : "account-nav account-nav-menu";
  if (!tt.dangNhap) {
    if (pathname === "/sign-in") return null;
    return (
      <div className={lop}>
        <Link href="/sign-in" className="btn btn-primary"><ChuCoDinh khoa="signIn" /></Link>
      </div>
    );
  }
  return (
    <div className={lop}>
      <a href={tt.trang} className="btn btn-primary"><ChuCoDinh khoa="myPage" /></a>
      <Link href="/sign-out" className="btn btn-secondary"><ChuCoDinh khoa="signOut" /></Link>
    </div>
  );
}
