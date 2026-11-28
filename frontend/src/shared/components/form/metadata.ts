export interface MetadataRow {
  key: string
  value: string
}

/** Record -> rows for the form. */
export function metadataToRows(metadata?: Record<string, unknown> | null): MetadataRow[] {
  if (!metadata || typeof metadata !== 'object') return []
  return Object.entries(metadata).map(([key, value]) => ({
    key,
    value: typeof value === 'string' ? value : JSON.stringify(value),
  }))
}

/** Rows from the form -> record for the API. */
export function rowsToMetadata(rows?: MetadataRow[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const row of rows ?? []) {
    const key = row?.key?.trim()
    if (key) out[key] = row.value ?? ''
  }
  return out
}
