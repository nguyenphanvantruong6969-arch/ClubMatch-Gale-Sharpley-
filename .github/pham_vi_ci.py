"""CI2: chọn phần test Windows cần chạy theo tệp đã đổi trong pull request.

    python .github/pham_vi_ci.py <tên sự kiện> <commit cơ sở>   -> hai dòng cho $GITHUB_OUTPUT: phan=, tep_doi=

- Chỉ đổi web, tài liệu: phan=[] (không chạy Windows; Linux vẫn chạy đủ 6 phần).
- Thêm tests/test_*.py: phan=["doi"], một job Windows chạy đúng các tệp test đó.
- Tệp nào khác, không phải pull request, hoặc không tính được: đủ 9 phần. Danh sách là danh sách CHO PHÉP,
  nên tệp lạ luôn chạy đủ. Nhánh main luôn chạy đủ khi push.
"""
import json
import os
import re
import subprocess
import sys

DAY_DU = list(range(1, 10))
KHONG_ANH_HUONG = re.compile(r"(web/|docs/|scripts/neon/).+|[^/]+\.md|\.github/workflows/web\.yml")
TEP_TEST = re.compile(r"tests/test_[A-Za-z0-9_]+\.py")


def chon(tep_doi):
    """(danh sách phần, danh sách tệp test đã đổi)."""
    test = sorted(t for t in tep_doi if TEP_TEST.fullmatch(t))
    if not tep_doi or any(not KHONG_ANH_HUONG.fullmatch(t) for t in tep_doi if t not in test):
        return DAY_DU, []
    return (["doi"], test) if test else ([], [])


def main(argv):
    su_kien, co_so = argv[1], argv[2]
    tep = []
    if su_kien == "pull_request":
        kq = subprocess.run(["git", "diff", "--name-only", "--no-renames", "-z", co_so + "...HEAD"],
                            capture_output=True, encoding="utf-8")
        tep = [t for t in kq.stdout.split("\0") if t] if kq.returncode == 0 else []
    phan, test = chon(tep)
    if test:
        test = [t for t in test if os.path.exists(t)]  # tệp test đã xoá thì không có gì để chạy
        phan = phan if test else []
    print("phan=" + json.dumps(phan))
    print("tep_doi=" + " ".join(test))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
