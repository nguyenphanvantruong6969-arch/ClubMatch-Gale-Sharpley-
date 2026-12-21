"use client";
import { useEffect } from "react";
import { ghiSuKien } from "@/lib/phan_tich/su_kien";
import { COOKIE_SU_KIEN_VAO } from "@/lib/ma_ca_nhan/cookie";

/**
 * MD4: vừa vào bằng mã (máy chủ đặt cookie ngắn `cm_su_kien_vao`, không chứa gì ngoài "1"): ghi một sự kiện phễu ở
 * trang đầu tiên mở ra (kể cả khi bị chuyển qua trang đồng ý A5), rồi xoá cookie.
 */
export default function SuKienVao() {
  useEffect(() => {
    if (!document.cookie.split("; ").includes(`${COOKIE_SU_KIEN_VAO}=1`)) return;
    document.cookie = `${COOKIE_SU_KIEN_VAO}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
    // PostHog tải sau khi trang hiện: đợi một chút để sự kiện không bị bỏ.
    const h = setTimeout(() => ghiSuKien("vao_ma_thanh_cong"), 1500);
    return () => clearTimeout(h);
  }, []);
  return null;
}
