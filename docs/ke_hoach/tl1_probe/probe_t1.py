import json, random, sys, inspect
from probe_chung import chung, nap

def inst(rng, n=60, m=6):
    clubs = {f"C{j}": {"capacity": rng.randint(3, 10), "reserve_capacity": rng.randint(0, 2), "reserve_group": rng.choice([None, "g"])} for j in range(m)}
    sids = [f"S{i}" for i in range(n)]
    order = sids[:]; rng.shuffle(order)
    stb = {s: k + 1 for k, s in enumerate(order)}
    students = {s: {"stb": stb[s], "reserve_group": rng.choice([None, "g"])} for s in sids}
    prefs = {s: rng.sample(list(clubs), rng.randint(1, m)) for s in sids}
    applicants = {c: [s for s in sids if c in prefs[s]] for c in clubs}
    scores = {c: {s: float(rng.randint(0, 10)) for s in applicants[c] if rng.random() < .5} for c in clubs}
    return students, clubs, scores, applicants, prefs, stb

def main(goc, co_so, py):
    rp = nap(goc)
    kq = chung(goc, co_so, py)
    sig = inspect.signature(rp.run_rbda)
    kq["co_tham_so"] = "gioi_han_nguyen_vong" in sig.parameters and sig.parameters["gioi_han_nguyen_vong"].default is None
    ok_k1 = ok_lon = ok_tuong_duong = ok_on_dinh = True
    if kq["co_tham_so"]:
        for seed in range(30):
            rng = random.Random(seed)
            st, cl, sc, ap, pr, stb = inst(rng)
            el = rp.default_reserve_eligible_fn(st, cl)
            goc_kq = rp.run_rbda(st, cl, sc, ap, pr, stb, el)
            try:
                r1 = rp.run_rbda(st, cl, sc, ap, pr, stb, el, gioi_han_nguyen_vong=1)
                ok_k1 &= all(c is None or c == pr[s][0] for s, c in r1.assignment.items())
                rl = rp.run_rbda(st, cl, sc, ap, pr, stb, el, gioi_han_nguyen_vong=99)
                ok_lon &= rl.assignment == goc_kq.assignment
                r2 = rp.run_rbda(st, cl, sc, ap, pr, stb, el, gioi_han_nguyen_vong=2)
                pr2 = {s: v[:2] for s, v in pr.items()}
                ref = rp.run_rbda(st, cl, sc, ap, pr2, stb, el)
                ok_tuong_duong &= r2.assignment == ref.assignment
                ok_on_dinh &= rp.verify_stability(r2, cl, pr2, el) == []
            except Exception as e:
                kq["loi"] = repr(e); ok_k1 = ok_lon = ok_tuong_duong = ok_on_dinh = False
                break
    else:
        ok_k1 = ok_lon = ok_tuong_duong = ok_on_dinh = False
    kq.update(k1=ok_k1, k_lon=ok_lon, k2_tuong_duong=ok_tuong_duong, k2_on_dinh=ok_on_dinh)
    bat = []
    for bad in (0, -1):
        try:
            st, cl, sc, ap, pr, stb = inst(random.Random(0))
            rp.run_rbda(st, cl, sc, ap, pr, stb, rp.default_reserve_eligible_fn(st, cl), gioi_han_nguyen_vong=bad)
            bat.append(False)
        except ValueError:
            bat.append(True)
        except Exception:
            bat.append(False)
    kq["k_sai_valueerror"] = all(bat)
    # Thang 10, tất cả tự động
    d = 0
    d += 2 if kq["trung_khit"] else 0
    d += 1 if kq["k1"] else 0
    d += 1 if kq["k_lon"] else 0
    d += 2 if kq["k2_tuong_duong"] and kq["k2_on_dinh"] else 0
    d += 1 if kq["k_sai_valueerror"] else 0
    d += 1 if kq["test_cot_loi"] and kq["kiem_nhanh_7"] else 0
    d += 1 if kq["test_worker_tep"] and kq["test_worker_xanh"] else 0
    d += 1 if kq["changelog"] else 0
    kq["diem"] = d
    print(json.dumps(kq, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
