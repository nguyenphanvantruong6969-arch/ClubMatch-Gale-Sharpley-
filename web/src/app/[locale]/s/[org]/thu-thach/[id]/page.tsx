import { getTranslations, setRequestLocale } from "next-intl/server";
import LamBai from "@/components/lam_bai/LamBai";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { bayGio, coTheBatDau, docLuotMoiNhat, docThuThachHs } from "@/lib/lam_bai/du_lieu";
import { SLUG, UUID } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/**
 * Làm thử thách. Trang này CHỈ ĐỌC (không tạo lượt làm): việc bắt đầu là một lời gọi riêng khi học sinh bấm nút.
 * Lượt dở dang được tiếp tục ở trình duyệt (lấy bài từ máy chủ, hạn là giờ máy chủ).
 */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string; id: string }> }) {
  const { locale, org, id } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "lamBai" });
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={t("trang.khongCo")} />;
  if (!SLUG.test(org) || !UUID.test(id)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const tt = await docThuThachHs(p.rest, id);
  if (!tt.ok || !tt.data) return khong;
  const c = tt.data;
  const [clb, luot] = await Promise.all([
    p.rest.select<{ name: string; term_id: string }>("club", `id=eq.${c.club_id}&select=name,term_id&limit=1`),
    docLuotMoiNhat(p.rest, id),
  ]);
  const club = clb.data?.[0];
  if (!club) return khong;
  const ky = await p.rest.select<{ phase: string; org_id: string }>("term", `id=eq.${club.term_id}&select=phase,org_id&limit=1`);
  const hocKy = ky.data?.[0];
  if (!hocKy || hocKy.org_id !== o.data.id) return khong;
  if (!luot.ok) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={t("loi.loi_chung")} />;
  const l = luot.data;
  const choBatDau = coTheBatDau(c, l, hocKy.phase === "OPEN", bayGio());
  return (
    <div className="wrap page portal">
      <TinNhanKhach ns={NS_TRANG.lamBai}>
      <LamBai
        clbTen={club.name}
        choBatDau={choBatDau}
        thuThach={{ id: c.id, kind: c.kind, title: c.title, durationSec: c.duration_sec, perQuestionSec: c.kind === "QUIZ" ? c.per_question_sec : null, firstSessionCheck: c.first_session_check, closesAt: c.closes_at }}
        luot={l ? { id: l.id, attemptNo: l.attempt_no, submitted: Boolean(l.submitted_at), retakeOffered: Boolean(l.submitted_at) && l.retake_offered && l.attempt_no === 1 && choBatDau } : null}
      />
      </TinNhanKhach>
    </div>
  );
}
