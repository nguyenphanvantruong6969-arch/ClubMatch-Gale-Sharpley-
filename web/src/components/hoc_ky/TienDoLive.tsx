"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { batDauHoiDinhKy, CHU_KY_TIEN_DO_MS } from "@/lib/hoc_ky/hoi_dinh_ky";

/**
 * Chỉ ADMIN dùng (trang tiến độ, khi học kỳ đang mở): làm mới số đếm mỗi 15 giây khi tab đang hiện (C5: hỏi định kỳ thay
 * Realtime). Mỗi lần làm mới vẫn đọc qua RLS bằng token của admin. Gói trang học sinh KHÔNG import tệp này (test `dang_ky.test.ts` canh).
 */
export default function TienDoLive({ termId }: { termId: string }) {
  const router = useRouter();
  useEffect(() => batDauHoiDinhKy(() => router.refresh(), CHU_KY_TIEN_DO_MS, document, window), [termId, router]);
  return null;
}
