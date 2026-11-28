import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Col, DatePicker, Row, Segmented, Space, Statistic, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageHeader from '../../../shared/components/common/PageHeader'
import { formatDate, formatMoney } from '../../../shared/utils/format'
import { OutstandingRow, Payment, PaymentFilters, useOutstanding, usePayments } from '../api'

function BalanceTable({ rows, kind, loading }: { rows?: OutstandingRow[]; kind: 'clients' | 'workers'; loading: boolean }) {
  const columns: ColumnsType<OutstandingRow> = [
    {
      title: kind === 'clients' ? 'Client' : 'Worker',
      dataIndex: 'name',
      render: (name: string, r) => <Link to={`/${kind}/${r.id}`}>{name}</Link>,
    },
    {
      title: 'Tasks',
      dataIndex: 'taskCount',
      width: 70,
      align: 'right',
      render: (n: number, r) => (
        <Link to={`/tasks?${kind === 'clients' ? `clientId=${r.id}&clientPaid=false` : `workerId=${r.id}&workerPaid=false`}`}>{n}</Link>
      ),
    },
    { title: 'Since', dataIndex: 'oldestDeadline', width: 110, render: (v: string | null) => formatDate(v) },
    {
      title: 'Due (PKR)',
      dataIndex: 'outstandingPkr',
      align: 'right',
      render: (v: number) => <strong>{formatMoney(v)}</strong>,
    },
  ]
  return (
    <Table<OutstandingRow>
      rowKey="id"
      size="small"
      columns={columns}
      dataSource={rows}
      loading={loading}
      pagination={rows && rows.length > 10 ? { pageSize: 10 } : false}
      locale={{ emptyText: kind === 'clients' ? 'Nobody owes you' : 'You owe nobody' }}
    />
  )
}

export default function PaymentsPage() {
  const { data: balances, isLoading } = useOutstanding()
  const [filters, setFilters] = useState<PaymentFilters>({ page: 1, limit: 20 })
  const { data: payments, isFetching } = usePayments(filters)

  const totalOwedToYou = balances?.clients.reduce((a, r) => a + r.outstandingPkr, 0) ?? 0
  const totalYouOwe = balances?.workers.reduce((a, r) => a + r.outstandingPkr, 0) ?? 0

  const columns: ColumnsType<Payment> = [
    { title: 'Date', dataIndex: 'paidOn', width: 110, render: (v: string) => formatDate(v) },
    {
      title: 'Type',
      dataIndex: 'direction',
      width: 110,
      render: (d: string) => (d === 'in' ? <Tag color="green">From client</Tag> : <Tag color="orange">To worker</Tag>),
    },
    {
      title: 'Who',
      key: 'who',
      render: (_, p) => {
        const who = p.direction === 'in' ? p.task?.client : p.task?.worker
        const kind = p.direction === 'in' ? 'clients' : 'workers'
        return who ? <Link to={`/${kind}/${who.id}`}>{who.name}</Link> : '-'
      },
    },
    { title: 'Task', key: 'task', render: (_, p) => (p.task ? <Link to={`/tasks/${p.task.id}`}>{p.task.name}</Link> : '-') },
    { title: 'Amount', key: 'amount', render: (_, p) => formatMoney(p.amount, p.currency) },
    { title: 'PKR', dataIndex: 'amountPkr', align: 'right', render: (v: number) => formatMoney(v) },
    { title: 'Method', dataIndex: 'method', render: (v) => v || '-' },
  ]

  const range = filters.from && filters.to ? ([dayjs(filters.from), dayjs(filters.to)] as [dayjs.Dayjs, dayjs.Dayjs]) : null

  return (
    <div>
      <PageHeader title="Payments" subtitle="Who owes what, and every payment recorded." />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={<Statistic title="Clients owe you (PKR)" value={totalOwedToYou} precision={0} loading={isLoading} />}
          >
            <BalanceTable rows={balances?.clients} kind="clients" loading={isLoading} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Statistic title="You owe workers (PKR)" value={totalYouOwe} precision={0} loading={isLoading} />}>
            <BalanceTable rows={balances?.workers} kind="workers" loading={isLoading} />
          </Card>
        </Col>
      </Row>

      <Card
        title="Recorded payments"
        style={{ marginTop: 16 }}
        extra={
          <Space wrap>
            <Segmented
              size="small"
              value={filters.direction ?? 'all'}
              onChange={(v) => setFilters((f) => ({ ...f, direction: v === 'all' ? undefined : (v as 'in' | 'out'), page: 1 }))}
              options={[
                { label: 'All', value: 'all' },
                { label: 'From clients', value: 'in' },
                { label: 'To workers', value: 'out' },
              ]}
            />
            <DatePicker.RangePicker
              size="small"
              value={range}
              format="DD MMM YY"
              onChange={(d) =>
                setFilters((f) => ({ ...f, from: d?.[0]?.format('YYYY-MM-DD'), to: d?.[1]?.format('YYYY-MM-DD'), page: 1 }))
              }
            />
          </Space>
        }
      >
        <Table<Payment>
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={payments?.payments}
          loading={isFetching}
          scroll={{ x: 760 }}
          locale={{ emptyText: 'No payments recorded yet. Record them from a task page.' }}
          pagination={{
            current: filters.page,
            pageSize: filters.limit,
            total: payments?.total ?? 0,
            showSizeChanger: true,
            onChange: (page, limit) => setFilters((f) => ({ ...f, page, limit })),
          }}
        />
      </Card>
    </div>
  )
}
