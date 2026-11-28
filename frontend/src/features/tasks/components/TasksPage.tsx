import { useState } from 'react'
import { Button } from 'antd'
import { DownloadOutlined, PlusOutlined } from '@ant-design/icons'
import { apiClient, getErrorMessage } from '../../../shared/utils/apiClient'
import { notificationService } from '../../../shared/utils/notification'
import PageHeader from '../../../shared/components/common/PageHeader'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters'
import type { TaskFilters } from '../../../shared/types/task'
import TaskFilterBar from './TaskFilterBar'
import TaskTable from './TaskTable'
import TaskFormModal from './TaskFormModal'

const NUMERIC = ['page', 'limit', 'clientId', 'workerId', 'instituteId', 'dueWithinDays'] as const

export default function TasksPage() {
  const { canCreate } = usePermissions()
  const [createOpen, setCreateOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  // Filters live in the URL, so e.g. /tasks?clientId=3&overdue=true can be bookmarked.
  const { filters, setFilters, clearFilters } = useUrlFilters<TaskFilters & Record<string, string | number | undefined>>(
    NUMERIC,
    { page: 1, limit: 20 },
  )

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Every task, with money in and out."
        extra={
          <>
            <Button
              icon={<DownloadOutlined />}
              loading={exporting}
              onClick={async () => {
                setExporting(true)
                try {
                  // Same filters as the table, all pages.
                  await apiClient.download('/task/export', { ...filters, page: undefined, limit: undefined }, 'tasks.csv')
                } catch (e) {
                  notificationService.error({ message: 'Export failed', description: getErrorMessage(e) })
                } finally {
                  setExporting(false)
                }
              }}
            >
              Export CSV
            </Button>
            {canCreate && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
                New task
              </Button>
            )}
          </>
        }
      />
      <TaskFilterBar filters={filters} onChange={setFilters} onClear={() => clearFilters()} />
      <TaskTable filters={filters} onChange={(patch) => setFilters(patch, { resetPage: false })} />
      <TaskFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
