"""AV1: `web/src/lib/bao_mat/goi_co_nhat_ky.ts` nhận ra lần từ chối vì jsonb in khoá `ok` trước `data`, `errors`."""
from test_w2_rls import pg  # noqa: F401


def test_jsonb_in_khoa_ok_truoc(pg):  # noqa: F811
    rc, out, err = pg.psql("select jsonb_build_object('errors', '[]'::jsonb, 'data', null, 'ok', false)::text;")
    assert rc == 0, err
    assert out.strip().startswith('{"ok": false,'), out
