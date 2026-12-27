/** PK1: bộ xác thực giả bằng phần mềm (P-256, attestation "none") để kiểm chữ ký thật trong vitest. Dữ liệu MÔ PHỎNG. */
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";

const b64 = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64url");
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest();

/** CBOR vừa đủ: số nguyên, chuỗi, byte, map. */
function cbor(x: unknown): Buffer {
  const dau = (kieu: number, n: number) =>
    n < 24 ? Buffer.from([(kieu << 5) | n]) : n < 256 ? Buffer.from([(kieu << 5) | 24, n]) : Buffer.from([(kieu << 5) | 25, n >> 8, n & 255]);
  if (typeof x === "number") return x >= 0 ? dau(0, x) : dau(1, -1 - x);
  if (typeof x === "string") return Buffer.concat([dau(3, Buffer.byteLength(x)), Buffer.from(x)]);
  if (x instanceof Uint8Array) return Buffer.concat([dau(2, x.length), x]);
  const m = x instanceof Map ? [...x] : Object.entries(x as object);
  return Buffer.concat([dau(5, m.length), ...m.flatMap(([k, v]) => [cbor(k), cbor(v)])]);
}

export interface Sai { origin?: string; rpID?: string; thach?: string; khongUV?: boolean; dem?: number; khoaKhac?: boolean }

export function mayXacThuc() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const khac = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey;
  const jwk = publicKey.export({ format: "jwk" });
  const cose = cbor(new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x!, "base64url")], [-3, Buffer.from(jwk.y!, "base64url")]]));
  const id = randomBytes(32);
  let dem = 0;
  const authData = (rpID: string, co: number, d: number, them = Buffer.alloc(0)) => {
    const n = Buffer.alloc(4);
    n.writeUInt32BE(d);
    return Buffer.concat([sha(rpID), Buffer.from([co]), n, them]);
  };
  const client = (type: string, thach: string, origin: string) => Buffer.from(JSON.stringify({ type, challenge: thach, origin, crossOrigin: false }));

  return {
    id: b64(id),
    dangKy(o: { challenge: string }, rpID: string, origin: string, sai: Sai = {}) {
      const len = Buffer.alloc(2);
      len.writeUInt16BE(id.length);
      const dinh = Buffer.concat([Buffer.alloc(16), len, id, cose]);
      const ad = authData(sai.rpID ?? rpID, sai.khongUV ? 0x41 : 0x45, 0, dinh);
      return {
        id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {},
        response: {
          clientDataJSON: b64(client("webauthn.create", sai.thach ?? o.challenge, sai.origin ?? origin)),
          attestationObject: b64(cbor({ fmt: "none", attStmt: {}, authData: ad })),
          transports: ["internal" as const],
        },
      };
    },
    xacNhan(o: { challenge: string }, rpID: string, origin: string, sai: Sai = {}) {
      dem = sai.dem ?? dem + 1;
      const ad = authData(sai.rpID ?? rpID, sai.khongUV ? 0x01 : 0x05, dem);
      const cd = client("webauthn.get", sai.thach ?? o.challenge, sai.origin ?? origin);
      return {
        id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {},
        response: {
          clientDataJSON: b64(cd), authenticatorData: b64(ad),
          signature: b64(sign("sha256", Buffer.concat([ad, sha(cd)]), sai.khoaKhac ? khac : privateKey)),
        },
      };
    },
  };
}
