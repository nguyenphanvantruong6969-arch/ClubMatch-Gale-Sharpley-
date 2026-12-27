# Branch handoff: claude/av2a-sieu-du-lieu

- Goal: ASVS 14.2.8, strip location and device metadata from challenge uploads. Item AV2 (follow-up of AV1).
- Done: `sieu_du_lieu.ts` (pure, runs in the browser), wired in `LamBai.tsx` before the upload token is asked for; the server re-runs it on the file head in `xac-nhan-tep` and refuses a dirty file.
- Gotcha: HEIC, MP4, MOV and WebM are overwritten in place because byte offsets inside the file must stay valid. Same input array returned = nothing to remove.
- Next: none on this branch.
