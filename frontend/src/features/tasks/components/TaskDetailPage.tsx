import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Popconfirm,
  Result,
  Row,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd'
import { ArrowLeftOutlined, CopyOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { notificationService } from '../../../shared/utils/notification'
import { formatDate, formatMoney } from '../../../shared/utils/format'
import { TASK_STATUS_COLORS, TASK_STATUS_LABELS } from '../../../shared/types/enums'
import type { Task } from '../../../shared/types/task'
import { useDeleteTask, useTask } from '../api'
import TaskFormModal from './TaskFormModal'
import TaskPayments from '../../payments/components/TaskPayments'
import ActivityList from '../../audit/ActivityList'

const rateHint: React.CSSProperties = { fontSize: 12, color: '#8c8c8c', marginTop: 2 }

/** "= 5,532 PKR at 276.6" (rate frozen on this task) */
const rateLine = (currency?: string | null, rate?: number | null, pkr?: number) => {
  if (!currency || currency === 'PKR') return 'No conversion needed'
  return rate ? `= ${formatMoney(pkr ?? 0, 'PKR')} at ${rate}` : `= ${formatMoney(pkr ?? 0, 'PKR')}`
}

const paidTag = (paid: boolean) => (paid ? <Tag color="green">Yes</Tag> : <Tag>No</Tag>)

export default function TaskDetailPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { canCreate, canEdit, canDelete } = usePermissions()
  const { data: task, isLoading, isError } = useTask(id)
  const remove = useDeleteTask()
  const [editOpen, setEditOpen] = useState(false)
  const [duplicateOpen, setDuplicateOpen] = useState(false)

  if (isLoading) return <Card><Skeleton active /></Card>
  if (isError || !task) {
    return <Result status="404" title="Task not found" extra={<Link to="/tasks">Back to tasks</Link>} />
  }

  // A copy for "Duplicate": same client, worker, type and money; no dates or paid flags.
  const template: Partial<Task> = {
    name: task.name,
    taskType: task.taskType,
    client: task.client,
    clientId: task.clientId,
    worker: task.worker,
    workerId: task.workerId,
    amount: task.amount,
    workerBudget: task.workerBudget,
  }
  const metadata = Object.entries(task.metadata ?? {})

  return (
    <div>
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ padding: 0, marginBottom: 8 }}>
        Back
      </Button>
      <PageHeader
        title={task.name}
        subtitle={
          <Space size={8}>
            <Tag color={TASK_STATUS_COLORS[task.status]}>{TASK_STATUS_LABELS[task.status]}</Tag>
            <span>{task.taskType}</span>
          </Space>
        }
        extra={
          <>
            {canCreate && (
              <Button icon={<CopyOutlined />} onClick={() => setDuplicateOpen(true)}>
                Duplicate
              </Button>
            )}
            {canEdit && (
              <Button type="primary" icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            )}
            {canDelete && (
              <Popconfirm
                title="Delete this task?"
                okText="Delete"
                okButtonProps={{ danger: true, loading: remove.isPending }}
                onConfirm={async () => {
                  await remove.mutateAsync(task.id)
                  notificationService.success({ message: 'Task deleted' })
                  navigate('/tasks')
                }}
              >
                <Button danger icon={<DeleteOutlined />}>
                  Delete
                </Button>
              </Popconfirm>
            )}
          </>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title="Charge" value={formatMoney(task.amount, task.currency)} />
            <div style={rateHint}>{rateLine(task.currency, task.exchangeRate, task.amountPkr)}</div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title="Received" value={formatMoney(task.receivedAmount, task.currency)} />
            <div style={rateHint}>
              {task.clientPaid ? 'Fully received' : task.amount > 0 ? `${formatMoney(Math.max(task.amount - task.receivedAmount, 0), task.currency)} due` : '-'}
            </div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title="Worker budget" value={task.worker ? formatMoney(task.workerBudget, task.workerCurrency) : '-'} />
            <div style={rateHint}>
              {task.worker ? rateLine(task.workerCurrency, task.workerExchangeRate, task.workerBudgetPkr) : 'No worker'}
            </div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Profit (PKR)"
              value={task.profit}
              precision={0}
              valueStyle={{ color: task.profit < 0 ? '#cf1322' : '#3f8600' }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Task" style={{ height: '100%' }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Client">
                {task.client ? <Link to={`/clients/${task.client.id}`}>{task.client.name}</Link> : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Institute">
                {task.client?.institute ? (
                  <Link to={`/institutes/${task.client.institute.id}`}>{task.client.institute.name}</Link>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Deadline">
                {formatDate(task.deadlineDate)}
                {task.deadlineTime ? `, ${task.deadlineTime.slice(0, 5)}` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="Submitted on">{formatDate(task.submittedOnDate)}</Descriptions.Item>
              <Descriptions.Item label="Created">{formatDate(task.createdAt)}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="People" style={{ height: '100%' }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Received from client">
                {paidTag(task.clientPaid)}
                {!task.clientPaid && task.receivedAmount > 0 && formatMoney(task.receivedAmount, task.currency)}
              </Descriptions.Item>
              <Descriptions.Item label="Worker">
                {task.worker ? <Link to={`/workers/${task.worker.id}`}>{task.worker.name}</Link> : 'Not assigned'}
              </Descriptions.Item>
              <Descriptions.Item label="Paid to worker">
                {task.worker ? paidTag(task.workerPaid) : '-'}
                {task.worker && !task.workerPaid && task.workerPaidAmount > 0 && formatMoney(task.workerPaidAmount, task.workerCurrency)}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24}>
          <TaskPayments task={task} />
        </Col>

        <Col xs={24}>
          <Card title="Notes">
            {task.description ? (
              <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: metadata.length ? 16 : 0 }}>
                {task.description}
              </Typography.Paragraph>
            ) : null}
            {metadata.length ? (
              <Descriptions column={1} size="small">
                {metadata.map(([k, v]) => (
                  <Descriptions.Item key={k} label={k}>
                    {typeof v === 'string' ? v : JSON.stringify(v)}
                  </Descriptions.Item>
                ))}
              </Descriptions>
            ) : null}
            {!task.description && !metadata.length && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No notes" />
            )}
          </Card>
        </Col>

        <Col xs={24}>
          <Card title="History">
            <ActivityList entity="task" entityId={task.id} />
          </Card>
        </Col>
      </Row>

      <TaskFormModal open={editOpen} onClose={() => setEditOpen(false)} task={task} />
      <TaskFormModal
        open={duplicateOpen}
        onClose={() => setDuplicateOpen(false)}
        template={template}
        onSaved={(t) => navigate(`/tasks/${t.id}`)}
      />
    </div>
  )
}
