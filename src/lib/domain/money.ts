export type Money = number | string | null | undefined;

/** Converts taka (number or Postgres numeric string) to integer paisa, so sums never drift. */
export function toPaisa(value: Money): number {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function fromPaisa(paisa: number): number {
  return paisa / 100;
}

export function sumMoney(values: Money[]): number {
  return fromPaisa(values.reduce<number>((total, v) => total + toPaisa(v), 0));
}
