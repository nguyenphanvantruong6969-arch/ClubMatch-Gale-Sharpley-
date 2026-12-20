"""LT3: đọc bản xuất nghiên cứu (JSON tải từ trang học kỳ của web) và ghi ra CSV để phân tích.

Dùng: python du_lieu_test/nghien_cuu/doc_ban_xuat.py <tep.json> <thu_muc_ra>
Ghi: nguyen_vong.csv, ket_qua.csv, clb.csv, tong_hop.json (khảo sát, phản hồi, khiếu nại đã gộp nhóm < 5).
Chỉ thư viện chuẩn. Từ chối tệp có cột không thuộc bản xuất khử định danh (phòng nhầm tệp có tên / mã học sinh).
Dữ liệu tải từ trường là dữ liệu THẬT đã khử định danh; số liệu mô phỏng trong du_lieu_test/ vẫn là MÔ PHỎNG.
"""
import csv
import json
import os
import re
import sys

COT_NV = ["hs", "buoi", "nv", "clb"]
COT_KQ = ["hs", "buoi", "clb", "nv", "tang", "vong", "so_boc_tham"]
KHOA = {"phien_ban", "tao_luc", "nguong_nhom", "hoc_ky", "clb", "nguyen_vong", "ket_qua", "khao_sat", "phan_hoi", "khieu_nai"}
HS = re.compile(r"^[0-9a-f]{16}$")


def kiem(d):
    """Lỗi (chuỗi) nếu tệp không đúng bản xuất khử định danh phiên bản 1; None nếu đúng."""
    if not isinstance(d, dict) or set(d) != KHOA or d.get("phien_ban") != 1:
        return "khong_phai_ban_xuat_nghien_cuu_v1"
    for bang, cot in (("nguyen_vong", COT_NV), ("ket_qua", COT_KQ)):
        for dong in d[bang]:
            if set(dong) != set(cot):
                return "cot_la_trong_%s" % bang
            if not HS.match(str(dong["hs"])):
                return "dinh_danh_khong_phai_bam"
    return None


def ghi(d, ra):
    os.makedirs(ra, exist_ok=True)
    for ten, cot in (("nguyen_vong", COT_NV), ("ket_qua", COT_KQ)):
        with open(os.path.join(ra, ten + ".csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=cot)
            w.writeheader()
            for dong in sorted(d[ten], key=lambda r: (r["hs"], r["buoi"], r.get("nv") or 0)):
                w.writerow(dong)
    with open(os.path.join(ra, "clb.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["buoi", "nhan"])
        w.writeheader()
        for dong in sorted(d["clb"], key=lambda r: (r["buoi"], r["nhan"])):
            w.writerow(dong)
    with open(os.path.join(ra, "tong_hop.json"), "w", encoding="utf-8") as f:
        json.dump({k: d[k] for k in ("nguong_nhom", "hoc_ky", "khao_sat", "phan_hoi", "khieu_nai")}, f, ensure_ascii=False, indent=2)


def main(argv):
    if len(argv) != 3:
        print(__doc__)
        return 2
    with open(argv[1], encoding="utf-8") as f:
        d = json.load(f)
    loi = kiem(d)
    if loi:
        print("Tệp không hợp lệ: " + loi)
        return 1
    ghi(d, argv[2])
    print("Đã ghi %d dòng nguyện vọng, %d dòng kết quả vào %s" % (len(d["nguyen_vong"]), len(d["ket_qua"]), argv[2]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
