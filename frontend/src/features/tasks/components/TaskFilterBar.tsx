import { useState } from 'react'
import { Badge, Button, Card, DatePicker, Grid, Select, Space, Tag, Typography } from 'antd'
import { ClearOutlined, FilterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import SearchInput from '../../../shared/components/form/SearchInput'
import { ClientSelect, WorkerSelect } from '../../../shared/components/form/RemoteSelect'
import { brandColors } from '../../../shared/styles/theme'
import { TASK_STATUS_LABELS, TaskStatus } from '../../../shared/types/enums'
import { useTaskTypes } from '../../settings/api'
import type { TaskFilters } from '../../../shared/types/task'
import type { FilterPatch } from '../../../shared/hooks/useUrlFilters'
import { useClient } from '../../clients/api'
import { useWorker } from '../../workers/api'

export const OVERDUE_BG = '#fde2e1'

interface TaskFilterBarProps {
  filters: TaskFilters
  onChange: (patch: FilterPatch<TaskFilters>) => void
  onClear: () => void
  /** Hide pickers that are fixed by the page (e.g. client on a client's page). */
  hide?: Array<'client' | 'worker'>
}

const yesNo = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
]

/** Keys that count as "a filter is on" for the Clear button. */
const FILTER_KEYS: (keyof TaskFilters)[] = [
  'search',
  'clientId',
  'workerId',
  'status',
  'taskType',
  'clientPaid',
  'workerPaid',
  'deadlineDateFrom',
  'deadlineDateTo',
  'dueWithinDays',
  'overdue',
]

export default function TaskFilterBar({ filters, onChange, onClear, hide = [] }: TaskFilterBarProps) {
  // Labels for ids that came from the URL (the selects only know names they fetched).
  const taskTypes = useTaskTypes()
  const isPhone = Grid.useBreakpoint().md === false
  const [showMore, setShowMore] = useState(false)
  const client = useClient(hide.includes('client') || !filters.clientId ? NaN : filters.clientId)
  const worker = useWorker(hide.includes('worker') || !filters.workerId ? NaN : filters.workerId)

  // Ids fixed by the page (hidden pickers) aren't something the user can clear.
  const activeCount = FILTER_KEYS.filter(
    (k) =>
      filters[k] !== undefined &&
      filters[k] !== '' &&
      !(k === 'clientId' && hide.includes('client')) &&
      !(k === 'workerId' && hide.includes('worker')),
  ).length

  const quick = [
    {
      label: 'Due this week',
      on: filters.dueWithinDays === 7,
      toggle: (on: boolean) => onChange({ dueWithinDays: on ? 7 : undefined, overdue: undefined }),
    },
    {
      label: 'Overdue',
      on: filters.overdue === 'true',
      toggle: (on: boolean) =>
        onChange({
          overdue: on ? 'true' : undefined,
          dueWithinDays: undefined,
        }),
    },
    {
      label: 'Unassigned',
      on: filters.status === TaskStatus.PENDING,
      toggle: (on: boolean) => onChange({ status: on ? TaskStatus.PENDING : undefined }),
    },
    {
      label: 'Client hasn’t paid',
      on: filters.clientPaid === 'false',
      toggle: (on: boolean) => onChange({ clientPaid: on ? 'false' : undefined }),
    },
    {
      label: 'Worker unpaid',
      on: filters.workerPaid === 'false',
      toggle: (on: boolean) => onChange({ workerPaid: on ? 'false' : undefined }),
    },
  ]

  const range =
    filters.deadlineDateFrom && filters.deadlineDateTo
      ? ([dayjs(filters.deadlineDateFrom), dayjs(filters.deadlineDateTo)] as [dayjs.Dayjs, dayjs.Dayjs])
      : null

  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        <Space wrap size={[6, 6]}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Quick:
          </Typography.Text>
          {quick.map((q) => (
            <Tag.CheckableTag key={q.label} checked={q.on} onChange={q.toggle}>
              {q.label}
            </Tag.CheckableTag>
          ))}
        </Space>

        <Space wrap size={[8, 8]}>
          <SearchInput
            icon
            placeholder="Search task, client, worker"
            value={filters.search ?? ''}
            onChange={(v) => onChange({ search: v || undefined })}
            style={{ width: isPhone ? '100%' : 240 }}
          />
          {isPhone && (
            <Button icon={<FilterOutlined />} onClick={() => setShowMore((v) => !v)}>
              {showMore ? 'Fewer filters' : 'More filters'}
            </Button>
          )}
          {(!isPhone || showMore) && !hide.includes('client') && (
            <ClientSelect
              placeholder="Client"
              value={filters.clientId}
              initialOption={client.data}
              onChange={(v) => onChange({ clientId: v })}
              style={{ width: 170 }}
            />
          )}
          {(!isPhone || showMore) && !hide.includes('worker') && (
            <WorkerSelect
              placeholder="Worker"
              value={filters.workerId}
              initialOption={worker.data}
              onChange={(v) => onChange({ workerId: v })}
              style={{ width: 160 }}
            />
          )}
          {(!isPhone || showMore) && (
            <>
              <Select
                allowClear
                placeholder="Status"
                value={filters.status}
                onChange={(v) => onChange({ status: v })}
                style={{ width: 140 }}
                options={Object.values(TaskStatus).map((v) => ({
                  value: v,
                  label: TASK_STATUS_LABELS[v],
                }))}
              />
              <Select
                allowClear
                showSearch
                placeholder="Type"
                value={filters.taskType}
                onChange={(v) => onChange({ taskType: v })}
                style={{ width: 160 }}
                options={taskTypes.map((v) => ({ value: v, label: v }))}
              />
              <Select
                allowClear
                placeholder="Received"
                value={filters.clientPaid}
                onChange={(v) => onChange({ clientPaid: v })}
                style={{ width: 115 }}
                options={yesNo}
              />
              <Select
                allowClear
                placeholder="Worker paid"
                value={filters.workerPaid}
                onChange={(v) => onChange({ workerPaid: v })}
                style={{ width: 125 }}
                options={yesNo}
              />
              <DatePicker.RangePicker
                value={range}
                format="DD MMM YY"
                placeholder={['Deadline from', 'to']}
                onChange={(dates) =>
                  onChange({
                    deadlineDateFrom: dates?.[0]?.format('YYYY-MM-DD'),
                    deadlineDateTo: dates?.[1]?.format('YYYY-MM-DD'),
                  })
                }
              />
            </>
          )}
          {activeCount > 0 && (
            <Badge count={activeCount} size="small">
              <Button icon={<ClearOutlined />} onClick={onClear}>
                Clear
              </Button>
            </Badge>
          )}
        </Space>

        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          <span
            style={{
              background: brandColors.status.deadlineWarning,
              padding: '0 6px',
              marginRight: 8,
            }}
          >
            due in 5 days
          </span>
          <span style={{ background: OVERDUE_BG, padding: '0 6px', marginRight: 8 }}>overdue</span>
          <span
            style={{
              background: brandColors.status.submitted,
              padding: '0 6px',
            }}
          >
            submitted / paid
          </span>
        </Typography.Text>
      </Space>
    </Card>
  )
}
