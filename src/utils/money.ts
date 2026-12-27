export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new Error("Invalid monetary amount");
  }
  return Math.round(amount * 100);
}

export function fromMinorUnits(minor: number): number {
  if (!Number.isFinite(minor)) {
    return 0;
  }
  return Math.round(minor) / 100;
}

export function sumMinorUnits(values: readonly number[]): number {
  return values.reduce((acc, v) => acc + Math.round(v), 0);
}

export function calculatePercentage(
  partMinor: number,
  totalMinor: number,
): number {
  if (totalMinor <= 0) return 0;
  const pct = (partMinor / totalMinor) * 100;
  return Math.min(100, Math.round(pct * 10) / 10);
}

export function formatMoneyText(
  amountMinor: number,
  currency: "USD" = "USD",
): string {
  const amount = fromMinorUnits(amountMinor);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
