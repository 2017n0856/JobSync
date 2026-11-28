import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

type FilterValue = string | number | undefined
export type FilterPatch<T> = { [K in keyof T]?: T[K] | undefined | null }

/**
 * Keeps list filters in the URL query string, so a filtered view can be
 * bookmarked, shared, survives refresh, and works with the back button.
 *
 * @param numericKeys keys parsed as numbers (page, limit, ids…)
 * @param defaults    values used when a key is absent (not written to the URL)
 */
export function useUrlFilters<T extends Record<string, FilterValue>>(
  numericKeys: readonly (keyof T & string)[],
  defaults: Partial<T> = {},
) {
  const [params, setParams] = useSearchParams()

  const filters = useMemo(() => {
    const out: Record<string, FilterValue> = { ...defaults }
    params.forEach((value, key) => {
      if (value === '') return
      out[key] = numericKeys.includes(key) ? Number(value) : value
    })
    return out as T
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  /** Merge a patch into the URL. Changing any filter resets to page 1 unless told otherwise. */
  const setFilters = useCallback(
    (patch: FilterPatch<T>, { resetPage = true }: { resetPage?: boolean } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === null || v === '') next.delete(k)
            else next.set(k, String(v))
          }
          if (resetPage && !('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  /** Remove every filter except the listed keys (e.g. keep page size). */
  const clearFilters = useCallback(
    (keep: string[] = ['limit']) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams()
          keep.forEach((k) => prev.get(k) && next.set(k, prev.get(k)!))
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return { filters, setFilters, clearFilters }
}
