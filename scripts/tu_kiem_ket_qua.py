# -*- coding: utf-8 -*-
"""BM4: tự kiểm kết quả xếp CLB từ gói tải ở trang "Tự kiểm kết quả".

    python scripts/tu_kiem_ket_qua.py goi.json

Ba bước, mỗi bước in ĐẠT hoặc TRƯỢT:
  1. Cam kết: SHA-256(hạt_giống ‖ term_id ‖ muối) bằng mã cam kết công bố lúc mở cổng (gói không có cam kết thì bỏ qua bước này).
  2. Chạy lại ĐÚNG động cơ của trang web (web/api/phan_bo/chay.py, FA-DAA + Wharton) trên dữ liệu ẩn danh với hạt giống đã lộ.
  3. So kết quả chạy lại với kết quả trong gói, dòng theo dòng, và so băm kết quả.
Không cần mạng, không cần tài khoản. Cần Python 3.11+ và các gói trong requirements.txt của kho mã.
"""
import hashlib
import importlib.util
import json
import os
import sys

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def nap_dong_co():
    if GOC not in sys.path:
        sys.path.insert(0, GOC)
    spec = importlib.util.spec_from_file_location("tu_kiem_chay", os.path.join(GOC, "web", "api", "phan_bo", "chay.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def kiem(goi, dong_co=None, thu_muc_tam=None):
    """Trả danh sách (bước, đạt?, ghi chú)."""
    m = dong_co or nap_dong_co()
    ket = []
    seed, term, muoi, cam_ket = goi.get("hat_giong"), goi.get("term_id"), goi.get("muoi"), goi.get("cam_ket")
    if cam_ket:
        tinh = hashlib.sha256(("%s%s%s" % (seed, term, muoi)).encode("utf-8")).hexdigest()
        ket.append(("cam_ket", tinh == cam_ket, tinh))
    else:
        ket.append(("cam_ket", None, "học kỳ này mở cổng trước khi có cam kết"))
    kq = m.xep(goi.get("du_lieu") or {}, seed, thu_muc_tam=thu_muc_tam)
    if not kq.get("ok"):
        ket.append(("chay_lai", False, json.dumps(kq.get("errors"), ensure_ascii=False)))
        return ket
    lai = m.goi_tu_kiem(goi["du_lieu"], kq["data"]["rows"])
    ket.append(("chay_lai", True, "%d dòng" % len(lai["ket_qua"])))
    khac = [i for i, (a, b) in enumerate(zip(lai["ket_qua"], goi.get("ket_qua") or [])) if a != b]
    cung = lai["ket_qua"] == goi.get("ket_qua") and lai["bam_ket_qua"] == goi.get("bam_ket_qua")
    ket.append(("so_ket_qua", cung, "khớp" if cung else "lệch từ dòng %s" % (khac[0] + 1 if khac else "cuối")))
    return ket


TEN = {"cam_ket": "Cam kết hạt giống", "chay_lai": "Chạy lại động cơ", "so_ket_qua": "Kết quả trùng khớp"}


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 1:
        print(__doc__)
        return 2
    with open(argv[0], encoding="utf-8") as f:
        goi = json.load(f)
    goi = goi.get("data", goi) if isinstance(goi, dict) else goi
    ket = kiem(goi)
    for buoc, dat, ghi in ket:
        print("%-22s %s  %s" % (TEN[buoc], "BỎ QUA" if dat is None else ("ĐẠT" if dat else "TRƯỢT"), ghi))
    ok = all(d is not False for _, d, _ in ket) and len(ket) == 3
    print("KẾT LUẬN: %s" % ("kết quả công bố đúng là kết quả của động cơ với hạt giống đã cam kết" if ok
                             else "KHÔNG khớp, hãy báo nhà trường"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
