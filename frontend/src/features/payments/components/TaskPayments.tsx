import { useState } from 'react'
import { Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, Modal, Popconfirm, Progress, Row, Segmented, Select, Space, Table, Tag, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { Task } from '../../../shared/types/task'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { formatDate, formatMoney } from '../../../shared/utils/format'
import { notificationService } from '../../../shared/utils/notification'
import { NewPayment, Payment, PaymentDirection, useCreatePayment, useDeletePayment, useTaskPayments } from '../api'

const METHODS = ['Bank transfer', 'Easypaisa', 'JazzCash', 'Cash', 'PayPal', 'Wise']

/** Per side: currency, target and what's been settled so far (all in that side's currency). */
function sideOf(task: Task, direction: PaymentDirection) {
  return direction === 'in'
    ? { currency: task.currency ?? 'PKR', target: task.amount, done: task.receivedAmount, settled: task.clientPaid }
    : { currency: task.workerCurrency ?? 'PKR', target: task.workerBudget, done: task.workerPaidAmount, settled: task.workerPaid }
}

function RecordPaymentModal({
  task,
  direction,
  onClose,
}: {
  task: Task
  direction: PaymentDirection
  onClose: () => void
}) {
  const [form] = Form.useForm()
  const create = useCreatePayment(task.id)
  const { currency, target, done } = sideOf(task, direction)
  const remaining = Math.max(target - done, 0)

  return (
    <Modal
      title={direction === 'in' ? `Received from ${task.client?.name ?? 'client'}` : `Paid to ${task.worker?.name ?? 'worker'}`}
      open
      onCancel={onClose}
      okText="Save payment"
      confirmLoading={create.isPending}
      destroyOnHidden
      afterOpenChange={(o) => o && form.setFieldsValue({ amount: remaining || undefined, paidOn: dayjs() })}
      onOk={async () => {
        const v = await form.validateFields()
        const data: NewPayment = {
          direction,
          amount: v.amount,
          paidOn: v.paidOn.format('YYYY-MM-DD'),
          method: v.method || undefined,
          note: v.note?.trim() || undefined,
        }
        await create.mutateAsync(data)
        notificationService.success({ message: 'Payment saved' })
        onClose()
      }}
    >
      <Form form={form} layout="vertical" requiredMark="optional">
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="amount" label="Amount" rules={[{ required: true }]}>
              <InputNumber min={0.01} precision={2} style={{ width: '100%' }} autoFocus addonAfter={currency} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="paidOn" label="Date" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="method" label="Method">
              <Select allowClear showSearch options={METHODS.map((m) => ({ value: m, label: m }))} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="note" label="Note">
              <Input.TextArea rows={2} maxLength={1000} />
            </Form.Item>
          </Col>
        </Row>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          Still due: {formatMoney(remaining, currency)}. Paying it in full marks the task as{' '}
          {direction === 'in' ? 'received' : 'worker paid'}.
        </Typography.Text>
      </Form>
    </Modal>
  )
}

/** Dated payments for one task. Each adds to the task's "Received" / "Paid" amount. */
export default function TaskPayments({ task }: { task: Task }) {
  const { canCreate, canDelete } = usePermissions()
  const { data, isLoading } = useTaskPayments(task.id)
  const remove = useDeletePayment()
  const [view, setView] = useState<PaymentDirection>('in')
  const [modal, setModal] = useState<PaymentDirection | null>(null)

  const { currency, target, done, settled } = sideOf(task, view)
  const remaining = Math.max(target - done, 0)
  const rows = (data ?? []).filter((p) => p.direction === view)
  const recorded = rows.reduce((a, p) => a + p.amount, 0)

  return (
    <Card
      title="Payments"
      extra={
        <Segmented
          size="small"
          value={view}
          onChange={(v) => setView(v as PaymentDirection)}
          options={[
            { label: 'From client', value: 'in' },
            { label: 'To worker', value: 'out', disabled: !task.worker },
          ]}
        />
      }
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <div>
          <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
            <span>
              {formatMoney(done, currency)} of {formatMoney(target, currency)}{' '}
              {settled ? (
                <Tag color="green">{view === 'in' ? 'Received' : 'Paid'}</Tag>
              ) : (
                remaining > 0 && <Tag>{formatMoney(remaining, currency)} due</Tag>
              )}
            </span>
            {canCreate && (view === 'in' || task.worker) && (
              <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setModal(view)}>
                Record payment
              </Button>
            )}
          </Space>
          <Progress
            percent={target > 0 ? Math.min(100, Math.round((done / target) * 100)) : settled ? 100 : 0}
            showInfo={false}
            size="small"
            status={settled ? 'success' : 'normal'}
          />
          {done > 0 && recorded < done && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatMoney(done - recorded, currency)} was entered on the task without a dated payment.
            </Typography.Text>
          )}
        </div>

        <Table<Payment>
          rowKey="id"
          size="small"
          loading={isLoading}
          dataSource={rows}
          pagination={false}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No payments recorded" /> }}
          columns={[
            { title: 'Date', dataIndex: 'paidOn', width: 110, render: (v: string) => formatDate(v) },
            { title: 'Amount', key: 'amount', render: (_, p) => formatMoney(p.amount, p.currency) },
            { title: 'Method', dataIndex: 'method', render: (v) => v || '-' },
            { title: 'Note', dataIndex: 'note', ellipsis: true, render: (v) => v || '-' },
            ...(canDelete
              ? [
                  {
                    title: '',
                    key: 'del',
                    width: 44,
                    render: (_: unknown, p: Payment) => (
                      <Popconfirm
                        title="Delete this payment?"
                        description="It will be taken off the task's received / paid amount."
                        okText="Delete"
                        okButtonProps={{ danger: true }}
                        onConfirm={async () => {
                          await remove.mutateAsync(p.id)
                          notificationService.success({ message: 'Payment deleted' })
                        }}
                      >
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Delete payment" />
                      </Popconfirm>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Space>

      {modal && <RecordPaymentModal task={task} direction={modal} onClose={() => setModal(null)} />}
    </Card>
  )
}
