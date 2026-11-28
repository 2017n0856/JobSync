import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Col, Row, Statistic, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ClockCircleOutlined, ExclamationCircleOutlined, PlusOutlined, UserDeleteOutlined, WalletOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import PageHeader from '../../../shared/components/common/PageHeader'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { formatDate, formatMoney } from '../../../shared/utils/format'
import { TASK_STATUS_COLORS, TASK_STATUS_LABELS, TaskStatus } from '../../../shared/types/enums'
import type { Task } from '../../../shared/types/task'
import { TaskFormModal } from '../../tasks'
import { useDashboard } from '../api'
import MonthlyChart from './MonthlyChart'

/** Simple overview: 4 cards, what's due this week, revenue vs profit for 6 months. */
export default function DashboardHome() {
  const { canCreate } = usePermissions()
  const [taskOpen, setTaskOpen] = useState(false)
  const { data, isLoading } = useDashboard()
  const c = data?.cards

  const cards = [
    {
      title: 'Due this week',
      value: c?.dueThisWeek,
      icon: <ClockCircleOutlined />,
      to: '/tasks?dueWithinDays=7&sortBy=deadlineDate&sortOrder=ASC',
    },
    {
      title: 'Overdue',
      value: c?.overdue,
      icon: <ExclamationCircleOutlined />,
      to: '/tasks?overdue=true&sortBy=deadlineDate&sortOrder=ASC',
      danger: !!c?.overdue,
    },
    {
      title: 'Unassigned',
      value: c?.unassigned,
      icon: <UserDeleteOutlined />,
      to: `/tasks?status=${TaskStatus.PENDING}`,
    },
  ]

  const columns: ColumnsType<Task> = [
    {
      title: 'Deadline',
      dataIndex: 'deadlineDate',
      width: 120,
      render: (v: string, t) => {
        const days = dayjs(v).startOf('day').diff(dayjs().startOf('day'), 'day')
        return (
          <span>
            {formatDate(v, 'ddd DD MMM')}
            <span style={{ color: '#8c8c8c', fontSize: 12 }}>
              {' '}
              · {days === 0 ? 'today' : days === 1 ? 'tomorrow' : `${days}d`}
              {t.deadlineTime ? ` ${t.deadlineTime.slice(0, 5)}` : ''}
            </span>
          </span>
        )
      },
    },
    { title: 'Task', dataIndex: 'name', render: (name, t) => <Link to={`/tasks/${t.id}`}>{name}</Link> },
    { title: 'Client', key: 'client', render: (_, t) => (t.client ? <Link to={`/clients/${t.client.id}`}>{t.client.name}</Link> : '-') },
    { title: 'Worker', key: 'worker', render: (_, t) => (t.worker ? t.worker.name : <Tag>Unassigned</Tag>) },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 120,
      render: (s: TaskStatus) => <Tag color={TASK_STATUS_COLORS[s]}>{TASK_STATUS_LABELS[s]}</Tag>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={dayjs().format('dddd, D MMMM YYYY')}
        extra={
          canCreate && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setTaskOpen(true)}>
              New task
            </Button>
          )
        }
      />

      <Row gutter={[16, 16]}>
        {cards.map((card) => (
          <Col xs={12} lg={6} key={card.title}>
            <Link to={card.to}>
              <Card hoverable size="small" style={{ height: '100%' }}>
                <Statistic
                  title={card.title}
                  value={card.value ?? 0}
                  loading={isLoading}
                  prefix={card.icon}
                  valueStyle={card.danger ? { color: '#cf1322' } : undefined}
                />
              </Card>
            </Link>
          </Col>
        ))}
        <Col xs={12} lg={6}>
          <Link to="/tasks?clientPaid=false">
            <Card hoverable size="small" style={{ height: '100%' }}>
              <Statistic
                title="Clients owe you"
                value={c?.receivablePkr ?? 0}
                precision={0}
                suffix={<span style={{ fontSize: 13 }}>PKR</span>}
                loading={isLoading}
                prefix={<WalletOutlined />}
              />
              <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                You owe workers {formatMoney(c?.payablePkr ?? 0, 'PKR')}
              </div>
            </Card>
          </Link>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={14}>
          <Card
            title="Due in the next 7 days"
            style={{ height: '100%' }}
            extra={<Link to="/tasks?dueWithinDays=7&sortBy=deadlineDate&sortOrder=ASC">View all</Link>}
          >
            <Table<Task>
              rowKey="id"
              size="small"
              columns={columns}
              dataSource={data?.upcoming}
              loading={isLoading}
              pagination={false}
              scroll={{ x: 560 }}
              locale={{ emptyText: 'Nothing due this week' }}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card title="Revenue vs profit, last 6 months" style={{ height: '100%' }} loading={isLoading}>
            {data && <MonthlyChart data={data.monthly} />}
          </Card>
        </Col>
      </Row>

      <TaskFormModal open={taskOpen} onClose={() => setTaskOpen(false)} />
    </div>
  )
}
