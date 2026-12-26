"""CI4: chạy vài tệp test CSDL có ít test nhưng mỗi test rất lâu, rải TỪNG TEST lần lượt cho các máy chủ Postgres.

    W2_PG_CONG="5432 5433" python .github/chay_rai.py <tệp...>

pytest-xdist luôn giao trước ít nhất hai test cho mỗi tiến trình nên hay dồn hai test ~3 phút vào một chỗ. Ở đây
test thứ i chạy ở tiến trình i mod n, mỗi tiến trình dùng một cổng. Mã thoát khác 0 nếu có tiến trình hỏng,
hoặc nếu tổng số test đã chạy khác số test tìm thấy.
"""
import os
import re
import subprocess
import sys

PYTEST = [sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider"]


def rai(ds, n):
    return [p for p in (ds[i::n] for i in range(n)) if p]


def so_da_chay(ra):
    """Số test có kết quả (đạt, hỏng, lỗi, bỏ qua) ở dòng tổng kết của pytest."""
    dong = ra.strip().splitlines()[-1] if ra.strip() else ""
    return sum(int(k) for k in re.findall(r"(\d+) (?:passed|failed|errors?|skipped|xfailed|xpassed)", dong))


def main(tep):
    cong = os.environ["W2_PG_CONG"].split()
    tim = subprocess.run(PYTEST + ["--collect-only"] + tep, capture_output=True, text=True)
    ds = [d for d in tim.stdout.splitlines() if "::" in d]
    if tim.returncode != 0 or not ds:
        print(tim.stdout[-3000:] + tim.stderr[-3000:])
        return 1
    chay = [subprocess.Popen(PYTEST + ["--durations=5"] + p, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                             env=dict(os.environ, PGPORT=c)) for p, c in zip(rai(ds, len(cong)), cong)]
    ma, tong = 0, 0
    for i, t in enumerate(chay):
        ra, _ = t.communicate()
        print("== tien trinh %d (cong %s)\n%s" % (i, cong[i], ra))
        ma, tong = ma or t.returncode, tong + so_da_chay(ra)
    print("Tong: %d/%d test" % (tong, len(ds)))
    return ma or (tong != len(ds))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
