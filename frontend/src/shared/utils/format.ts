import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'

dayjs.extend(customParseFormat)

export const formatDate = (value?: string | null, fmt = 'DD MMM YYYY') =>
  value ? dayjs(value).format(fmt) : '-'

export const formatMoney = (value?: number | null, currency?: string | null) => {
  if (value === undefined || value === null || Number.isNaN(value)) return '-'
  const n = value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return currency ? `${n} ${currency}` : n
}

export const formatPkr = (value?: number | null) => formatMoney(value, 'PKR')

/**
 * Turns '' and undefined (e.g. a cleared input or select) into null, so that
 * clearing a field in an edit form actually clears it on the server.
 */
export function emptyToNull<T extends Record<string, unknown>>(values: T): T {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    out[k] = v === undefined || (typeof v === 'string' && v.trim() === '') ? null : v
  }
  return out as T
}
