"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import "./GsMoPhong.css";

/** The engine, fixtures and SVG load only when the section is about to scroll into view (PX performance budget). */
const GsMoPhong = dynamic(() => import("./GsMoPhong"), { ssr: false });

export default function GsMoPhongLazy() {
  const t = useTranslations("px5");
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setNear(true), 0);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="px5-slot">
      {near ? <GsMoPhong /> : <p className="px5-wait">{t("loading")}</p>}
    </div>
  );
}
