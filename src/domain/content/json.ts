// Helpers for JSON-encoded String columns (SQLite has no scalar lists).

export function parseStringList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function toStringList(items: readonly string[] | undefined): string {
  return JSON.stringify(items ?? []);
}
