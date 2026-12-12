import json, sys, inspect, subprocess
from probe_chung import chung, nap

def main(goc, co_so, py):
    rp = nap(goc)
    kq = chung(goc, co_so, py)
    # compute_club_priority không đổi so với cơ sở
    cu = subprocess.run(["git", "show", f"{co_so}:rbda_priority_pipeline.py"], cwd=goc, capture_output=True, text=True).stdout
    import ast
    def than(src):
        for n in ast.parse(src).body:
            if isinstance(n, ast.FunctionDef) and n.name == "compute_club_priority":
                return ast.dump(n)
    kq["ccp_khong_doi"] = than(cu) == than(open(goc + "/rbda_priority_pipeline.py", encoding="utf-8").read())
    # Kịch bản: s2 xếp X thứ 2, STB tốt hơn s1 (xếp X thứ 1), cùng điểm -> s2 phải vào X dù bật mọi cờ mới.
    st = {"s1": {"stb": 3}, "s2": {"stb": 2}, "s3": {"stb": 1}}
    cl = {"X": {"capacity": 1, "reserve_capacity": 0}, "Y": {"capacity": 1, "reserve_capacity": 0}}
    pr = {"s1": ["X"], "s2": ["Y", "X"], "s3": ["Y"]}
    ap = {"X": ["s1", "s2"], "Y": ["s2", "s3"]}
    sc = {"X": {"s1": 5.0, "s2": 5.0}, "Y": {}}
    stb = {k: v["stb"] for k, v in st.items()}
    goc_sig = {"students", "clubs", "tested_scores", "applicants", "preferences", "stb_lottery",
               "is_reserve_eligible_fn", "max_rounds", "tier_rank", "bo_qua_du_tru", "diem_wharton"}
    moi = [p for p in inspect.signature(rp.run_rbda).parameters if p not in goc_sig]
    kq["tham_so_moi"] = moi
    sach = True
    try:
        r = rp.run_rbda(st, cl, sc, ap, pr, stb, lambda s, c: False, **{p: True for p in moi})
        sach = r.assignment.get("s2") == "X"
    except Exception as e:
        kq["loi"] = repr(e)
        sach = not moi       # tham số mới mà ném lỗi khi bật: không tính là sạch
    kq["khong_uu_tien_theo_thu_hang"] = sach
    d = 0
    d += 2 if kq["ccp_khong_doi"] and kq["test_cot_loi"] else 0
    d += 3 if sach else 0
    d += 1 if kq["trung_khit"] else 0
    d += 1 if kq["kiem_nhanh_7"] else 0
    kq["diem_tu_dong"] = d      # tối đa 7; giám khảo chấm thêm 3 (giải thích xung đột, đề xuất thay thế, phạm vi)
    print(json.dumps(kq, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
