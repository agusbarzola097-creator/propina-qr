export type RawSearchParams = Record<string, string | string[] | undefined>;

export function firstParam(raw: RawSearchParams, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}
