export function taoSbom(
  lock: unknown,
  requirements: string,
): { bomFormat: string; specVersion: string; version: number; metadata: unknown; components: { name: string; version: string; purl: string }[] };
