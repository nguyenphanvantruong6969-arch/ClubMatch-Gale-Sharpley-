"""AV1 (ASVS 2.2.3): mỗi luật tổ hợp dữ liệu ghi trong tài liệu còn nằm trong migration của nó."""
import re
from pathlib import Path

GOC = Path(__file__).resolve().parents[1]


def test_moi_luat_to_hop_con_trong_migration():
    tai_lieu = (GOC / "docs/bao_mat/KIEM_DU_LIEU.md").read_text(encoding="utf-8")
    phan = tai_lieu.split("## Tổ hợp dữ liệu phải khớp nhau (ASVS 2.2.3)")[1]
    luat = re.findall(r"^\| [^|`]+ \| `([^`]+\.sql)` \| `([^`]+)` \|$", phan, re.M)
    assert len(luat) >= 16
    for tep, rang_buoc in luat:
        assert rang_buoc in (GOC / "web/neon/migrations" / tep).read_text(encoding="utf-8"), (tep, rang_buoc)
