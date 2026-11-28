import { useState } from 'react'
import type { TaskFilters } from '../../../shared/types/task'
import type { FilterPatch } from '../../../shared/hooks/useUrlFilters'
import TaskFilterBar from './TaskFilterBar'
import TaskTable from './TaskTable'

interface EntityTasksProps {
  /** Filters that define the set, e.g. { clientId: 3 }. Not removable by the user. */
  scope: Pick<TaskFilters, 'clientId' | 'workerId' | 'instituteId'>
  hide?: Array<'client' | 'worker'>
}

const DEFAULTS: TaskFilters = { page: 1, limit: 10 }

/** Filterable task history for one client / worker / institute (local state, not the URL). */
export default function EntityTasks({ scope, hide = [] }: EntityTasksProps) {
  const [own, setOwn] = useState<TaskFilters>(DEFAULTS)
  const filters = { ...own, ...scope }

  const update = (patch: FilterPatch<TaskFilters>, resetPage = true) =>
    setOwn((prev) => {
      const next: Record<string, unknown> = { ...prev }
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === null || v === '') delete next[k]
        else next[k] = v
      }
      if (resetPage && !('page' in patch)) next.page = 1
      return next as TaskFilters
    })

  return (
    <>
      <TaskFilterBar
        filters={filters}
        onChange={(p) => update(p)}
        onClear={() => setOwn({ ...DEFAULTS, limit: own.limit })}
        hide={hide}
      />
      <TaskTable filters={filters} onChange={(p) => update(p, false)} hideColumns={hide} />
    </>
  )
}
