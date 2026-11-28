import { Link } from 'react-router-dom'
import { Card, Checkbox, Grid, List, Pagination, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType, SorterResult, TablePaginationConfig } from 'antd/es/table/interface'
import dayjs from 'dayjs'
import { brandColors } from '../../../shared/styles/theme'
import { formatDate, formatMoney } from '../../../shared/utils/format'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { TASK_STATUS_COLORS, TASK_STATUS_LABELS, TaskStatus } from '../../../shared/types/enums'
import type { Task, TaskFilters, TaskInput, TaskSortField } from '../../../shared/types/task'
import type { FilterPatch } from '../../../shared/hooks/useUrlFilters'
import { useSaveTask, useTasks } from '../api'
import { OVERDUE_BG } from './TaskFilterBar'

/** Excel-style highlighting, same rules as the spreadsheet. */
function cellStyle(task: Task, group: 'task' | 'client' | 'worker'): React.CSSProperties {
  const done = task.status === TaskStatus.SUBMITTED || task.status === TaskStatus.CANCELLED
  if (group === 'task') {
    if (task.status === TaskStatus.SUBMITTED) return { background: brandColors.status.submitted }
    if (!done && task.deadlineDate) {
      const days = dayjs(task.deadlineDate).startOf('day').diff(dayjs().startOf('day'), 'day')
      if (days < 0) return { background: OVERDUE_BG }
      if (days <= 5) return { background: brandColors.status.deadlineWarning }
    }
  }
  if (group === 'client' && task.clientPaid) return { background: brandColors.status.paymentComplete }
  if (group === 'worker' && task.worker && task.workerPaid) return { background: brandColors.status.paymentComplete }
  return {}
}

interface TaskTableProps {
  filters: TaskFilters
  /** Pagination and sorting changes. */
  onChange: (patch: FilterPatch<TaskFilters>) => void
  hideColumns?: Array<'client' | 'worker'>
  bordered?: boolean
}

export default function TaskTable({ filters, onChange, hideColumns = [], bordered = true }: TaskTableProps) {
  const { canEdit } = usePermissions()
  const screens = Grid.useBreakpoint()
  const isPhone = screens.md === false
  const { data, isFetching } = useTasks(filters)
  const save = useSaveTask()
  const savingId = save.isPending ? save.variables?.id : undefined

  const quickSave = (task: Task, data: Partial<TaskInput>) => save.mutate({ id: task.id, data })

  const sortOrderFor = (field: TaskSortField) =>
    (filters.sortBy ?? 'deadlineDate') === field
      ? (filters.sortOrder ?? 'DESC') === 'ASC'
        ? ('ascend' as const)
        : ('descend' as const)
      : null

  const allColumns: ColumnsType<Task> = [
    {
      title: 'Client',
      key: 'client',
      width: 110,
      onCell: (t) => ({ style: cellStyle(t, 'task') }),
      render: (_, t) => (t.client ? <Link to={`/clients/${t.client.id}`}>{t.client.name}</Link> : '-'),
    },
    {
      title: 'Task',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      sortOrder: sortOrderFor('name'),
      onCell: (t) => ({ style: cellStyle(t, 'task') }),
      render: (name: string, t) => (
        <Link to={`/tasks/${t.id}`} style={{ color: 'inherit', textDecoration: 'underline' }}>
          {name}
        </Link>
      ),
    },
    { title: 'Type', dataIndex: 'taskType', key: 'taskType', width: 100 },
    {
      title: 'Deadline',
      dataIndex: 'deadlineDate',
      key: 'deadlineDate',
      width: 95,
      sorter: true,
      sortOrder: sortOrderFor('deadlineDate'),
      onCell: (t) => ({ style: cellStyle(t, 'task') }),
      render: (v: string) => formatDate(v, 'DD-MMM-YY'),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 125,
      onCell: (t) => ({ style: cellStyle(t, 'task') }),
      render: (s: TaskStatus, t) =>
        canEdit ? (
          <Select
            size="small"
            variant="borderless"
            value={s}
            disabled={savingId === t.id}
            onChange={(status) => quickSave(t, { status })}
            style={{ width: '100%' }}
            popupMatchSelectWidth={false}
            options={Object.values(TaskStatus).map((v) => ({
              value: v,
              label: <Tag color={TASK_STATUS_COLORS[v]} style={{ margin: 0 }}>{TASK_STATUS_LABELS[v]}</Tag>,
            }))}
          />
        ) : (
          <Tag color={TASK_STATUS_COLORS[s]}>{TASK_STATUS_LABELS[s]}</Tag>
        ),
    },
    {
      title: 'Charge',
      key: 'amount',
      width: 90,
      align: 'right',
      onCell: (t) => ({ style: cellStyle(t, 'client') }),
      render: (_, t) => formatMoney(t.amount, t.currency),
    },
    {
      title: 'PKR',
      dataIndex: 'amountPkr',
      key: 'amountPkr',
      width: 85,
      align: 'right',
      sorter: true,
      sortOrder: sortOrderFor('amountPkr'),
      onCell: (t) => ({ style: cellStyle(t, 'client') }),
      render: (v: number) => formatMoney(v),
    },
    {
      title: 'Received',
      dataIndex: 'receivedAmount',
      key: 'clientPaid',
      width: 105,
      onCell: (t) => ({ style: cellStyle(t, 'client') }),
      render: (v: number, t) => (
        <Space size={6}>
          {canEdit && t.amount > 0 && (
            <Checkbox
              checked={t.clientPaid}
              disabled={savingId === t.id}
              aria-label={`Fully received for ${t.name}`}
              title="Tick when fully received"
              onChange={(e) => quickSave(t, { receivedAmount: e.target.checked ? t.amount : 0 })}
            />
          )}
          <span>{v > 0 ? formatMoney(v, t.currency) : '-'}</span>
        </Space>
      ),
    },
    {
      title: 'Worker',
      key: 'worker',
      width: 100,
      onCell: (t) => ({ style: cellStyle(t, 'worker') }),
      render: (_, t) => (t.worker ? <Link to={`/workers/${t.worker.id}`}>{t.worker.name}</Link> : '-'),
    },
    {
      title: 'Budget',
      dataIndex: 'workerBudget',
      key: 'workerBudget',
      width: 80,
      align: 'right',
      onCell: (t) => ({ style: cellStyle(t, 'worker') }),
      render: (v: number, t) => (t.worker ? formatMoney(v, t.workerCurrency) : '-'),
    },
    {
      title: 'Paid',
      dataIndex: 'workerPaidAmount',
      key: 'workerPaid',
      width: 105,
      onCell: (t) => ({ style: cellStyle(t, 'worker') }),
      render: (v: number, t) =>
        !t.worker ? (
          '-'
        ) : (
          <Space size={6}>
            {canEdit && t.workerBudget > 0 && (
              <Checkbox
                checked={t.workerPaid}
                disabled={savingId === t.id}
                aria-label={`Worker fully paid for ${t.name}`}
                title="Tick when fully paid"
                onChange={(e) => quickSave(t, { workerPaidAmount: e.target.checked ? t.workerBudget : 0 })}
              />
            )}
            <span>{v > 0 ? formatMoney(v, t.workerCurrency) : '-'}</span>
          </Space>
        ),
    },
    {
      title: 'Profit',
      dataIndex: 'profit',
      key: 'profit',
      width: 80,
      align: 'right',
      render: (v: number) => <span style={{ color: v < 0 ? '#cf1322' : undefined }}>{formatMoney(v)}</span>,
    },
  ]
  const columns = allColumns.filter((c) => !hideColumns.includes(c.key as 'client' | 'worker'))

  const handleChange = (
    p: TablePaginationConfig,
    _f: unknown,
    sorter: SorterResult<Task> | SorterResult<Task>[],
  ) => {
    const s = Array.isArray(sorter) ? sorter[0] : sorter
    const sortBy = s?.order ? (s.columnKey as TaskSortField) : undefined
    const sortOrder = s?.order ? (s.order === 'ascend' ? ('ASC' as const) : ('DESC' as const)) : undefined
    const sortChanged = sortBy !== filters.sortBy || sortOrder !== filters.sortOrder
    onChange({
      sortBy,
      sortOrder,
      page: sortChanged ? undefined : p.current,
      limit: p.pageSize,
    })
  }

  // Phones: a card per task instead of a 12-column table.
  if (isPhone) {
    const tasks = data?.tasks ?? []
    return (
      <Card styles={{ body: { padding: 0 } }}>
        <List
          loading={isFetching}
          dataSource={tasks}
          locale={{ emptyText: 'No tasks match' }}
          renderItem={(t) => (
            <List.Item style={{ padding: '10px 12px', display: 'block', ...cellStyle(t, 'task') }}>
              <Space direction="vertical" size={2} style={{ width: '100%' }}>
                <Space style={{ justifyContent: 'space-between', width: '100%' }} align="start">
                  <Link to={`/tasks/${t.id}`} style={{ fontWeight: 600 }}>
                    {t.name}
                  </Link>
                  <Tag color={TASK_STATUS_COLORS[t.status]} style={{ marginInlineEnd: 0 }}>
                    {TASK_STATUS_LABELS[t.status]}
                  </Tag>
                </Space>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {[!hideColumns.includes('client') && t.client?.name, t.taskType, t.deadlineDate && `due ${formatDate(t.deadlineDate, 'DD MMM')}`]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography.Text>
                <Space size={12} wrap style={{ fontSize: 12 }}>
                  <span>{formatMoney(t.amount, t.currency)}</span>
                  {canEdit && t.amount > 0 ? (
                    <Checkbox
                      checked={t.clientPaid}
                      disabled={savingId === t.id}
                      onChange={(e) => quickSave(t, { receivedAmount: e.target.checked ? t.amount : 0 })}
                    >
                      Received{!t.clientPaid && t.receivedAmount > 0 ? ` ${formatMoney(t.receivedAmount)}` : ''}
                    </Checkbox>
                  ) : (
                    <span>{t.clientPaid ? 'Received' : t.receivedAmount > 0 ? `Received ${formatMoney(t.receivedAmount)}` : 'Not received'}</span>
                  )}
                  {t.worker && !hideColumns.includes('worker') && <span>{t.worker.name}</span>}
                  {t.worker &&
                    (canEdit && t.workerBudget > 0 ? (
                      <Checkbox
                        checked={t.workerPaid}
                        disabled={savingId === t.id}
                        onChange={(e) => quickSave(t, { workerPaidAmount: e.target.checked ? t.workerBudget : 0 })}
                      >
                        Worker paid
                      </Checkbox>
                    ) : (
                      <span>{t.workerPaid ? 'Worker paid' : 'Worker unpaid'}</span>
                    ))}
                </Space>
              </Space>
            </List.Item>
          )}
        />
        {(data?.total ?? 0) > (filters.limit ?? 20) && (
          <div style={{ padding: 12, textAlign: 'center' }}>
            <Pagination
              simple
              current={filters.page ?? 1}
              pageSize={filters.limit ?? 20}
              total={data?.total ?? 0}
              onChange={(page) => onChange({ page })}
            />
          </div>
        )}
      </Card>
    )
  }

  return (
    <Card className="task-table" styles={{ body: { padding: 0 } }}>
      <Table<Task>
        rowKey="id"
        size="small"
        bordered={bordered}
        columns={columns}
        dataSource={data?.tasks}
        loading={isFetching && !save.isPending}
        scroll={{ x: 1100 }}
        onChange={handleChange}
        locale={{ emptyText: 'No tasks match' }}
        pagination={{
          current: filters.page ?? 1,
          pageSize: filters.limit ?? 20,
          total: data?.total ?? 0,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50, 100],
          showTotal: (total, r) => `${r[0]}-${r[1]} of ${total} tasks`,
          style: { padding: '0 12px' },
        }}
      />
    </Card>
  )
}
