/**
 * C5: tệp Excel (.xlsx) tối giản, không thêm thư viện: một ZIP lưu thẳng (không nén) gồm các tệp XML của SpreadsheetML.
 * Mọi ô là chuỗi `inlineStr` (Excel không bao giờ coi đó là công thức, nên tên bắt đầu bằng "=" hay "+" vẫn chỉ là chữ),
 * trừ ô số. Dòng đầu mỗi trang in đậm. Chỉ chạy phía máy chủ.
 */
export type O = string | number | null | undefined;
export type Trang = { ten: string; dong: O[][]; doRong?: number[] };

/** Số ký tự tối đa của một ô Excel. */
const TOI_DA_O = 32_767;
const XML_SAI = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;
const thoat = (s: string) =>
  s.replace(XML_SAI, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** AV1 (ASVS 1.2.10): chữ bắt đầu bằng ký tự mở công thức thì thêm dấu nháy đơn (tệp có thể được lưu lại thành CSV). */
const chongCongThuc = (s: string) => (/^[=+\-@\t\u0000]/.test(s) ? `'${s}` : s);

/** Tên trang hợp lệ cho Excel: tối đa 31 ký tự, không []:*?/\, không trùng (thêm số), không rỗng. */
export function tenTrang(ten: string[]): string[] {
  const da = new Set<string>();
  return ten.map((t, i) => {
    const goc = [...(t.slice(0, 200).replace(/[[\]:*?/\\]/g, " ").replace(XML_SAI, "").trim().replace(/^'+|'+$/g, "") || `Trang ${i + 1}`)];
    let ra = goc.slice(0, 31).join("");
    for (let n = 2; da.has(ra.toLowerCase()); n++) ra = goc.slice(0, 31 - ` (${n})`.length).join("") + ` (${n})`;
    da.add(ra.toLowerCase());
    return ra;
  });
}

function cot(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function trangXml(t: Trang): string {
  const cols = t.doRong?.length
    ? `<cols>${t.doRong.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(4, Math.min(80, w))}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const rows = t.dong.map((r, ri) => {
    const cells = r.map((v, ci) => {
      const ref = `${cot(ci)}${ri + 1}`;
      const s = ri === 0 ? ' s="1"' : "";
      if (v === null || v === undefined || v === "") return "";
      if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"${s}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${thoat(chongCongThuc(String(v)).slice(0, TOI_DA_O))}</t></is></c>`;
    }).join("");
    return `<row r="${ri + 1}">${cells}</row>`;
  }).join("");
  const dongBang = t.dong.length > 1 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${dongBang}${cols}<sheetData>${rows}</sheetData></worksheet>`;
}

const BANG_CRC = (() => {
  const b = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    b[n] = c >>> 0;
  }
  return b;
})();

export function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = BANG_CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP lưu thẳng (phương pháp 0). Ngày giờ cố định để cùng dữ liệu ra cùng tệp. */
export function zip(tep: { ten: string; noiDung: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const phan: Uint8Array[] = [];
  const muc: Uint8Array[] = [];
  let viTri = 0;
  for (const f of tep) {
    const ten = enc.encode(f.ten);
    const d = enc.encode(f.noiDung);
    const crc = crc32(d);
    const dau = new DataView(new ArrayBuffer(30));
    dau.setUint32(0, 0x04034b50, true); dau.setUint16(4, 20, true); dau.setUint16(6, 0x0800, true); dau.setUint16(8, 0, true);
    dau.setUint16(10, 0, true); dau.setUint16(12, 0x5a21, true); dau.setUint32(14, crc, true);
    dau.setUint32(18, d.length, true); dau.setUint32(22, d.length, true); dau.setUint16(26, ten.length, true); dau.setUint16(28, 0, true);
    const tt = new DataView(new ArrayBuffer(46));
    tt.setUint32(0, 0x02014b50, true); tt.setUint16(4, 20, true); tt.setUint16(6, 20, true); tt.setUint16(8, 0x0800, true);
    tt.setUint16(10, 0, true); tt.setUint16(12, 0, true); tt.setUint16(14, 0x5a21, true); tt.setUint32(16, crc, true);
    tt.setUint32(20, d.length, true); tt.setUint32(24, d.length, true); tt.setUint16(28, ten.length, true);
    tt.setUint32(42, viTri, true);
    phan.push(new Uint8Array(dau.buffer), ten, d);
    muc.push(new Uint8Array(tt.buffer), ten);
    viTri += 30 + ten.length + d.length;
  }
  const dai = muc.reduce((a, b) => a + b.length, 0);
  const cuoi = new DataView(new ArrayBuffer(22));
  cuoi.setUint32(0, 0x06054b50, true); cuoi.setUint16(8, tep.length, true); cuoi.setUint16(10, tep.length, true);
  cuoi.setUint32(12, dai, true); cuoi.setUint32(16, viTri, true);
  const tat = [...phan, ...muc, new Uint8Array(cuoi.buffer)];
  const ra = new Uint8Array(tat.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const p of tat) { ra.set(p, o); o += p.length; }
  return ra;
}

export function taoXlsx(trang: Trang[]): Uint8Array {
  const ds = trang.length ? trang : [{ ten: "Trang 1", dong: [] }];
  const ten = tenTrang(ds.map((t) => t.ten));
  const NS = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"';
  return zip([
    { ten: "[Content_Types].xml", noiDung: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ds.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { ten: "_rels/.rels", noiDung: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships ${NS}><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { ten: "xl/workbook.xml", noiDung: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${ten.map((t, i) => `<sheet name="${thoat(t)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` },
    { ten: "xl/_rels/workbook.xml.rels", noiDung: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships ${NS}>${ds.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${ds.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { ten: "xl/styles.xml", noiDung: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...ds.map((t, i) => ({ ten: `xl/worksheets/sheet${i + 1}.xml`, noiDung: trangXml(t) })),
  ]);
}
