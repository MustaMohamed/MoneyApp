export function normalizeBudgetName(name: string): string {
  return name.trim();
}

/** Trim, then case-insensitive: the house rule for two budget names. */
export function sameBudgetName(left: string, right: string): boolean {
  return normalizeBudgetName(left).toLowerCase() === normalizeBudgetName(right).toLowerCase();
}
