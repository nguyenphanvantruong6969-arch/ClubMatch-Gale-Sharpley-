// AV1 (ASVS 15.1.2): danh mục thư viện (SBOM) dạng CycloneDX 1.5 từ tệp khoá npm và requirements.txt của web.
// `npm sbom` từ chối cây này vì một phụ thuộc ngang của gói bên thứ ba, nên đọc thẳng tệp khoá.
//   node scripts/sbom.mjs > sbom.cdx.json      (chạy trong web/)
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const tenTuDuong = (k) => k.slice(k.lastIndexOf("node_modules/") + "node_modules/".length);

export function taoSbom(lock, requirements) {
  const thay = new Map();
  for (const [duong, goi] of Object.entries(lock.packages ?? {})) {
    if (!duong || goi.link) continue;
    const ten = goi.name ?? tenTuDuong(duong);
    const purl = `pkg:npm/${ten.replace(/^@/, "%40")}@${goi.version}`;
    const [thuatToan, b64] = (goi.integrity ?? "").split("-");
    thay.set(purl, {
      type: "library", name: ten, version: goi.version, purl,
      scope: goi.dev ? "excluded" : "required",
      ...(goi.resolved ? { externalReferences: [{ type: "distribution", url: goi.resolved }] } : {}),
      ...(thuatToan === "sha512" ? { hashes: [{ alg: "SHA-512", content: Buffer.from(b64, "base64").toString("hex") }] } : {}),
    });
  }
  for (const dong of requirements.split("\n")) {
    const m = dong.match(/^\s*([A-Za-z0-9._-]+)==([^\s;#]+)/);
    if (!m) continue;
    const purl = `pkg:pypi/${m[1].toLowerCase()}@${m[2]}`;
    thay.set(purl, { type: "library", name: m[1], version: m[2], purl, scope: "required" });
  }
  return {
    bomFormat: "CycloneDX", specVersion: "1.5", version: 1,
    metadata: { component: { type: "application", name: lock.name ?? "web" } },
    components: [...thay.values()].sort((a, b) => a.purl.localeCompare(b.purl)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const doc = (t) => readFileSync(new URL(`../${t}`, import.meta.url), "utf8");
  process.stdout.write(JSON.stringify(taoSbom(JSON.parse(doc("package-lock.json")), doc("requirements.txt")), null, 2) + "\n");
}
