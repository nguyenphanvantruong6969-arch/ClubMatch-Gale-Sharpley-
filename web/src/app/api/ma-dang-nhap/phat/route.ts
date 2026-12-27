import { readFile } from "node:fs/promises";
import path from "node:path";
import { getTranslations } from "@/i18n/dich_may_chu";
import { SITE_URL } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import { sqlDichVu } from "@/lib/db/admin";
import { xuLyPhat } from "@/lib/ma_ca_nhan/xu_ly_phat";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PHONG = path.join(process.cwd(), "src", "lib", "ma_ca_nhan", "phong");

/** MD3: admin trường phát mã / cấp lại -> PDF phiếu tải về ngay (xem xu_ly_phat.ts). */
export async function POST(req: Request) {
  return xuLyPhat(req, {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL,
    phien: async () => {
      const p = await layPhien();
      return "loi" in p ? p : { uid: p.uid };
    },
    sql: () => sqlDichVu(),
    quyen: async (orgId) => {
      const p = await layPhien();
      if ("loi" in p) return "khong_dang_nhap";
      const r = await p.rest.rpc<boolean>("has_role", { org: orgId, roles: ["school_admin"] });
      if (!r.ok) return r.errors[0]?.code ?? "loi_chung";
      return r.data === true ? null : "khong_du_quyen";
    },
    phienCu: () => chanPhienCu("/api/ma-dang-nhap/phat"),
    nhan: async (locale) => {
      const t = await getTranslations({ locale, namespace: "maDangNhap.pdf" });
      return {
        tieuDe: t("tieuDe"), lop: t("lop"), maHs: t("maHs"), giaoVien: t("giaoVien"), khongLop: t("khongLop"),
        huongDan: t.raw("huongDan") as string, giuKin: t("giuKin"), trang: t.raw("trang") as string, tenTep: t("tenTep"),
      };
    },
    tenTruong: async (orgId) => {
      const p = await layPhien();
      if ("loi" in p) return null;
      const o = await p.rest.select<{ name: string }>("organization", `id=eq.${orgId}&select=name&limit=1`);
      return o.ok ? o.data?.[0]?.name ?? null : null;
    },
    phong: async () => {
      const [thuong, dam] = await Promise.all([
        readFile(path.join(PHONG, "BeVietnamPro-Regular.ttf")),
        readFile(path.join(PHONG, "BeVietnamPro-Bold.ttf")),
      ]);
      return { thuong: new Uint8Array(thuong), dam: new Uint8Array(dam) };
    },
  });
}
