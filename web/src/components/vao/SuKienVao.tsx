"use client";
import { useEffect } from "react";
import { ghiSuKien } from "@/lib/phan_tich/su_kien";
import { TIEN_TO } from "@/lib/bao_mat/ten_cookie";
import { COOKIE_SU_KIEN_VAO } from "@/lib/ma_ca_nhan/cookie";

/**
 * MD4: vừa vào bằng mã (máy chủ đặt cookie ngắn `cm_su_kien_vao`, không chứa gì ngoài "1"): ghi một sự kiện phễu ở
 * trang đầu tiên mở ra (kể cả khi bị chuyển qua trang đồng ý A5), rồi xoá cookie.
 */
export default function SuKienVao() {
  useEffect(() => {
    const co = document.cookie.split("; ");
    const ten = [COOKIE_SU_KIEN_VAO, COOKIE_SU_KIEN_VAO.slice(TIEN_TO.length)].filter((t) => co.includes(`${t}=1`));
    if (!ten.length) return;
    for (const t of ten) document.cookie = `${t}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
    // PostHog tải sau khi trang hiện: đợi một chút để sự kiện không bị bỏ.
    const h = setTimeout(() => ghiSuKien("vao_ma_thanh_cong"), 1500);
    return () => clearTimeout(h);
  }, []);
  return null;
}
