"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";

/**
 * Chỉ ADMIN dùng (trang tiến độ): nghe thay đổi của bảng `registration` của học kỳ này rồi làm mới số đếm (gom lại, tối đa 1 lần / 2 giây).
 * Realtime vẫn đi qua RLS nên chỉ admin của trường nhận được. Gói trang học sinh KHÔNG import tệp này (test `dang_ky.test.ts` canh).
 */
export default function TienDoLive({ termId }: { termId: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = createClient();
    if (!sb) return;
    let cho: ReturnType<typeof setTimeout> | null = null;
    const kenh = sb
      .channel(`tien-do-${termId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "registration", filter: `term_id=eq.${termId}` }, () => {
        if (cho) return;
        cho = setTimeout(() => { cho = null; router.refresh(); }, 2000);
      })
      .subscribe();
    return () => { if (cho) clearTimeout(cho); void sb.removeChannel(kenh); };
  }, [termId, router]);
  return null;
}
