export type Buoc = { di: { toi: string; bam: number }[]; viec: { ten: string; bam: number }[] };
export type Viec = { ten: string; bam: number; trang: string; qua: string[] };
export const TOI_DA: number;
export function trangThaiCua(href: string, tai: string): string | null;
export function docCanh(html: string, tai: string): Buoc;
export function dem(canh: Map<string, Buoc>): { viec: Viec[]; xa: Map<string, { bam: number; qua: string[] }>; lac: string[] };
