"use client";

import LienKet from "@/components/LienKet";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useTrang } from "@/lib/ngon_ngu/dung_trang";
import { docTrangThai, type TrangThai } from "@/lib/auth/trang_cua_toi";
import ChuCoDinh from "./ChuCoDinh";
import { useCong } from "@/lib/portal/dung_cong";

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
export default function TaiKhoanNav({ kieu, khach }: { kieu: "dau" | "menu" | "hero"; khach?: ReactNode }) {
  const locale = useLocale();
  const pathname = useTrang();
  const cong = useCong();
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

  // PX9: nút ở phần mở đầu trang chủ dùng cùng trạng thái phiên với đầu trang. TD3: chưa đăng nhập thì hiện nút `khach`.
  if (kieu === "hero") {
    return tt.dangNhap ? <LienKet href={tt.trang} className="btn btn-primary"><ChuCoDinh khoa="myPage" /></LienKet> : khach;
  }
  const lop = kieu === "dau" ? "account-nav" : "account-nav account-nav-menu";
  // BT3: trong cổng thì chắc chắn đã đăng nhập (chưa thì trang đã chuyển đi), nên hiện ngay Đăng xuất; lối về trang chính là logo.
  if (cong) {
    return (
      <div className={lop}>
        <Link href="/sign-out" className={kieu === "dau" ? "btn btn-secondary cd-rong" : "btn btn-secondary"}><ChuCoDinh khoa="signOut" /></Link>
      </div>
    );
  }
  if (!tt.dangNhap) {
    // PX9: đầu trang luôn hiện nút Đăng nhập ở mọi bề rộng. TD3: thêm Đăng ký; màn hẹp thì Đăng ký nằm trong menu.
    const dangKy = <Link href={{ pathname: "/sign-in", query: { che: "dang-ky" } }} className={kieu === "dau" ? "btn btn-secondary cd-rong" : "btn btn-secondary"}><ChuCoDinh khoa="signUp" /></Link>;
    if (kieu === "menu") return <div className={lop}>{dangKy}</div>;
    if (pathname === "/sign-in") return null;
    return (
      <div className={lop}>
        <Link href="/sign-in" className="btn btn-secondary"><ChuCoDinh khoa="signIn" /></Link>
        {dangKy}
      </div>
    );
  }
  return (
    <div className={lop}>
      <LienKet href={tt.trang} className="btn btn-secondary"><ChuCoDinh khoa="myPage" /></LienKet>
      <Link href="/sign-out" className={kieu === "dau" ? "btn btn-secondary cd-rong" : "btn btn-secondary"}><ChuCoDinh khoa="signOut" /></Link>
    </div>
  );
}
