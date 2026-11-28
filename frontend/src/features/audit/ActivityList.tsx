import { useState } from 'react'
import { Empty, Pagination, Tag, Timeline, Typography } from 'antd'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { apiClient } from '../../shared/utils/apiClient'
import { usePermissions } from '../../shared/hooks/usePermissions'

dayjs.extend(relativeTime)

interface AuditEntry {
  id: number
  action: 'create' | 'update' | 'delete'
  entity: string
  entityId: string
  changes?: Record<string, unknown> | null
  userName: string | null
  createdAt: string
}

const ACTION = {
  create: { color: 'green', label: 'Created' },
  update: { color: 'blue', label: 'Changed' },
  delete: { color: 'red', label: 'Deleted' },
} as const

/** camelCase -> "camel case" */
const label = (k: string) => k.replace(/([A-Z])/g, ' $1').toLowerCase()
const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v))

/** Change history for one record (admin only; renders nothing for others). */
export default function ActivityList({ entity, entityId }: { entity: string; entityId: number | string }) {
  const { isAdmin } = usePermissions()
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['audit', entity, String(entityId), page],
    queryFn: () =>
      apiClient.get<{ entries: AuditEntry[]; total: number }>('/audit', { entity, entityId: String(entityId), page, limit: 10 }),
    enabled: isAdmin,
    placeholderData: keepPreviousData,
  })

  if (!isAdmin) return <Typography.Text type="secondary">Only admins can see the change history.</Typography.Text>
  if (!isLoading && !data?.entries.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No changes recorded yet" />

  return (
    <>
      <Timeline
        pending={isLoading ? 'Loading…' : undefined}
        items={(data?.entries ?? []).map((e) => ({
          color: ACTION[e.action].color,
          children: (
            <div>
              <div>
                <Tag color={ACTION[e.action].color}>{ACTION[e.action].label}</Tag>
                <strong>{e.userName ?? 'System'}</strong>{' '}
                <Typography.Text type="secondary" title={dayjs(e.createdAt).format('DD MMM YYYY HH:mm')}>
                  {dayjs(e.createdAt).fromNow()}
                </Typography.Text>
              </div>
              {e.action === 'update' && e.changes && (
                <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12 }}>
                  {Object.entries(e.changes).map(([k, v]) => {
                    const [before, after] = Array.isArray(v) ? v : [undefined, v]
                    return (
                      <li key={k}>
                        {label(k)}: <span style={{ color: '#8c8c8c', textDecoration: 'line-through' }}>{show(before)}</span> →{' '}
                        <span>{show(after)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ),
        }))}
      />
      {(data?.total ?? 0) > 10 && (
        <Pagination size="small" current={page} pageSize={10} total={data?.total} onChange={setPage} showSizeChanger={false} />
      )}
    </>
  )
}
