import { Suspense, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import BangChiDoc from "@/components/BangChiDoc";
import DoiVai from "@/components/trang/DoiVai";
import CanhPhienKhiDaVao from "@/components/CanhPhienKhiDaVao";
import ChuongThongBao from "@/components/thong_bao/ChuongThongBao";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import DangTai from "./DangTai";

/** Chỗ của chuông, cùng chiều cao với thanh thật, để trang không nhảy xuống khi số thông báo về. */
const ChoChuong = () => <div className="bell-bar no-print" aria-hidden="true"><div className="wrap"><span className="bell-link" /></div></div>;

/** Soát đồng ý điều khoản xong mới trả nội dung; chưa đồng ý thì `chanChuaDongY` chuyển sang trang đồng ý. */
async function DaDongY({ locale, children }: { locale: Locale; children: ReactNode }) {
  await chanChuaDongY(locale);
  return children;
}

/**
 * PX29: khung chung của các cổng. Khung chờ hiện ngay trong lúc soát đồng ý (A5) và đọc dữ liệu đầu trang; nội dung vẫn chỉ hiện sau khi
 * soát xong, như trước. Chuông tải riêng để không giữ chân cả trang.
 */
export default function KhungCong({ locale, cong, khoa, ben, children }: { locale: string; cong?: "s" | "t" | "a"; khoa?: string; ben?: ReactNode; children: ReactNode }) {
  const than = (
    <Suspense fallback={<><ChoChuong /><DangTai cong={cong} khoa={khoa} ngoai /></>}>
      <DaDongY locale={locale as Locale}>
        <CanhPhienKhiDaVao />
        <BangChiDoc locale={locale} />
        <DoiVai locale={locale} />
        <Suspense fallback={<ChoChuong />}><ChuongThongBao locale={locale} /></Suspense>
        {children}
      </DaDongY>
    </Suspense>
  );
  if (!ben) return than;
  // BT3: cổng có nhiều mục thì màn rộng có thanh bên; chuông nằm trong thanh bên thay cho dòng riêng.
  return (
    <div className="khung-cong">
      <div className="khung-ben no-print">
        {ben}
        <Suspense fallback={<ChoChuong />}>
          <DaDongY locale={locale as Locale}>
            <Suspense fallback={<ChoChuong />}><ChuongThongBao locale={locale} /></Suspense>
          </DaDongY>
        </Suspense>
      </div>
      <div className="khung-noi">{than}</div>
    </div>
  );
}
