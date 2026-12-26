"use client";
// AV1: trang Tham gia đã cầm mã mời (đã điền vào ô), nên quên cookie để trang Đăng nhập không đưa người dùng quay lại đây nữa.
import { useEffect } from "react";
import { quenMaNhoAction } from "@/app/[locale]/join/actions";

export default function QuenMaNho() {
  useEffect(() => {
    void quenMaNhoAction();
  }, []);
  return null;
}
