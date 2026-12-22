"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import "./GsMoPhong.css";

/** PX11: khối này nằm ở đầu trang nên có sẵn trong HTML; mã chạy ở một gói riêng, và chỉ tự chạy khi đã hiện trên màn hình. */
const GsMoPhong = dynamic(() => import("./GsMoPhong"));

export default function GsMoPhongLazy() {
  const ref = useRef<HTMLDivElement>(null);
  const [thay, setThay] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setThay(true); io.disconnect(); } }, { rootMargin: "-30% 0px -30% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref}>
      <GsMoPhong thay={thay} />
    </div>
  );
}
