# -*- coding: utf-8 -*-
"""SUA-F3 (web): migration 20261214030000_sua_f3_khoa_va_gioi_han_thu.sql.

K1  Bốn hành động của học sinh (nhận / từ chối lời mời, trả chỗ, trả chỗ do vắng) dọn lời mời hết hạn TRƯỚC, rồi mới khoá
    học sinh và CLB. Trước đây dọn SAU khi khoá: hai em làm cùng lúc trên một lời mời đã hết hạn thì bế tắc (40P01).
K2  Giới hạn thử mã: đếm theo khối 10 phút, kiểm cộng các khối trong một giờ qua, nên không ai được quá 5 lần sai trong
    bất kỳ 60 phút nào (trước: đếm theo giờ đồng hồ, sai 4 lần cuối giờ + 4 lần đầu giờ sau vẫn lọt).

Fixture B6 (tests/test_sua_f1_c6.py): s1 giữ LD, s4 giữ LE (đều sức chứa 1); s2 ở FD, chờ LD (1) và LE (1).
Thứ tự id: LD < FD < LE.
"""
import json
import threading
import time

from test_c1_phan_bo import _ma
from test_sua_f1_c6 import DD, LD, LE, TD, U, S, _b6, _cam, _huy_du_lieu, _offer, _tra, _tx, _tx_giu  # noqa: F401
from test_w2_rls import _as, pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401


def _ba_luong(pg, viec):  # noqa: F811
    """viec: [(khoá, sql, trễ giây)]. Mỗi việc một kết nối psql thật; trả {khoá: (rc, out, err)}."""
    ket = {}

    def chay(k, sql, tre):
        time.sleep(tre)
        ket[k] = pg.psql(sql)

    th = [threading.Thread(target=chay, args=v) for v in viec]
    [t.start() for t in th]
    [t.join() for t in th]
    return ket


# ------------------------------------------------------------------ K1
def test_K1_hai_em_cung_lam_tren_loi_moi_het_han_khong_loi(pg):  # noqa: F811
    """s2 nhận lời mời LD đã hết hạn, cùng lúc s4 trả chỗ LE. Cả hai việc đều dọn lời mời hết hạn của s2.

    Một kết nối giữ dòng lời mời 2 giây để ép thứ tự: s4 chạy trước, s2 sau. Cách cũ: s4 giữ LE rồi đợi dòng lời mời,
    s2 giữ LD rồi đợi LE, s4 dọn xong lại cần LD -> bế tắc. Cách mới: dọn trước khi khoá nên không ai giữ gì khi đợi.
    """
    _huy_du_lieu(pg)
    _cam(pg, _b6(pg) + _tra("s1") + "set local session_replication_role = replica; "
         "update public.seat_offer set het_luc = now() - interval '1 second' where club_id = '%s'; " % LD)
    loi_moi = "(select id from public.seat_offer where club_id = '%s' and membership_id = %s)" % (LD, S("s2"))
    giu = _tx_giu("select 1 from public.seat_offer where id = %s for update;" % loi_moi, 2, "")
    nhan = "public.tra_loi_loi_moi(%s, true)" % loi_moi
    tra = "public.tra_cho('%s', '%s')" % (TD, DD)
    ket = _ba_luong(pg, [("giu", giu, 0), ("s4", _tx("s4", tra), 0.5), ("s2", _tx("s2", nhan), 1.0)])
    for k in ("giu", "s4", "s2"):
        assert ket[k][0] == 0, (k, ket[k][2])
    s4, s2 = json.loads(ket["s4"][1]), json.loads(ket["s2"][1])
    assert s4["ok"], s4
    assert _ma(s2) == "loi_moi_da_dong" and s2["errors"][0]["params"]["trang_thai"] == "het_han", s2
    rc, out, err = pg.psql(_offer("s2", LD) + _offer("s2", LE))
    assert rc == 0, err
    assert out.splitlines() == ["het_han", "cho"]          # LE trống sau khi s4 trả: s2 (vị trí 1) được mời
    _huy_du_lieu(pg)


# ------------------------------------------------------------------ K2
BANG = "public.lan_thu_that_bai"
KHOI = "to_timestamp(floor(extract(epoch from %s) / 600) * 600)"


def _sai_ma_moi(n):
    return "".join("select public.tham_gia('ZZZZZZZZZ%d')::text;" % (i % 10) for i in range(n))


def test_K2_5_lan_sai_vat_qua_dau_gio_thi_lan_6_bi_khoa(pg):  # noqa: F811
    """3 lần sai ở khối 10 phút cuối giờ trước (dữ liệu dựng sẵn), 2 lần sai thật sau khi sang giờ: lần thứ 6 bị khoá,
    kể cả mã đúng. Theo giờ đồng hồ cũ thì giờ mới mới có 2 lần sai nên lần 6 lọt. Khối cũ hơn 70 phút không tính."""
    truoc = ("insert into %s (user_id, kind, window_start, fails) values "
             "('%s', 'ma_moi', date_trunc('hour', now()) - interval '10 minutes', 3), "
             "('%s', 'ma_moi', %s, 5);" % (BANG, U["o1"], U["o1"], KHOI % "now() - interval '80 minutes'"))
    rc, out, err = _as(pg, "o1", truoc, _sai_ma_moi(2) + "select public.tham_gia('AAAAAAAAAA')::text;"
                       + "reset role; select sum(fails) from %s where user_id = '%s' and window_start >= date_trunc('hour', now());"
                       % (BANG, U["o1"]))
    assert rc == 0, err
    dong = out.splitlines()
    kq = [json.loads(x) for x in dong if x.startswith("{")]
    assert [_ma(k) for k in kq] == ["ma_moi_sai", "ma_moi_sai", "qua_nhieu_lan_thu"], kq
    assert dong[-1] == "2"                                  # 2 lần sai thật đều ghi sau đầu giờ
