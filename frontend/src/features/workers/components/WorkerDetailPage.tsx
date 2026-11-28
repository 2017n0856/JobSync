import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Descriptions, Empty, Popconfirm, Result, Skeleton, Space, Tabs, Tag, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  InboxOutlined,
  PlusOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import StatGrid from '../../../shared/components/common/StatGrid'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { notificationService } from '../../../shared/utils/notification'
import { formatDate } from '../../../shared/utils/format'
import EntityTasks from '../../tasks/components/EntityTasks'
import ActivityList from '../../audit/ActivityList'
import TaskFormModal from '../../tasks/components/TaskFormModal'
import { useDeleteWorker, useSaveWorker, useWorker, useWorkerBankDetails, useWorkerSummary } from '../api'
import WorkerFormModal from './WorkerFormModal'

function BankDetails({ workerId }: { workerId: number }) {
  const [revealed, setRevealed] = useState(false)
  const { data, isFetching } = useWorkerBankDetails(workerId, revealed)
  return (
    <Space align="start">
      {revealed ? <Typography.Text copyable style={{ whiteSpace: 'pre-wrap' }}>{data?.bankDetails || '-'}</Typography.Text> : '••••••••'}
      <Button
        size="small"
        icon={revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
        loading={isFetching}
        onClick={() => setRevealed((r) => !r)}
      >
        {revealed ? 'Hide' : 'Reveal'}
      </Button>
    </Space>
  )
}

const tags = (list?: string[]) => (list?.length ? list.map((t) => <Tag key={t}>{t}</Tag>) : '-')

export default function WorkerDetailPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { canCreate, canEdit, canDelete, canViewSecrets } = usePermissions()
  const { data: worker, isLoading, isError } = useWorker(id)
  const summary = useWorkerSummary(id)
  const remove = useDeleteWorker()
  const save = useSaveWorker()
  const [editOpen, setEditOpen] = useState(false)
  const [taskOpen, setTaskOpen] = useState(false)

  if (isLoading) return <Card><Skeleton active /></Card>
  if (isError || !worker) {
    return <Result status="404" title="Worker not found" extra={<Link to="/workers">Back to workers</Link>} />
  }

  const s = summary.data
  const metadata = Object.entries(worker.metadata ?? {})
  const delivered = s?.byStatus.submitted ?? 0

  const toggleArchive = async () => {
    await save.mutateAsync({ id: worker.id, data: { isActive: !worker.isActive } })
    notificationService.success({ message: worker.isActive ? 'Worker archived' : 'Worker restored' })
  }

  return (
    <div>
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/workers')} style={{ padding: 0, marginBottom: 8 }}>
        Workers
      </Button>
      <PageHeader
        title={
          <Space>
            {worker.name}
            {worker.isSelf && <Tag color="purple">Me</Tag>}
            {!worker.isActive && <Tag>Archived</Tag>}
          </Space>
        }
        subtitle={worker.qualification || 'Worker'}
        extra={
          <>
            {canCreate && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setTaskOpen(true)}>
                New task
              </Button>
            )}
            {canEdit && (
              <Button icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            )}
            {canEdit && (
              <Button icon={worker.isActive ? <InboxOutlined /> : <UndoOutlined />} loading={save.isPending} onClick={toggleArchive}>
                {worker.isActive ? 'Archive' : 'Restore'}
              </Button>
            )}
            {canDelete && (
              <Popconfirm
                title="Delete this worker?"
                description="Workers that have tasks can't be deleted. Archive them instead."
                okButtonProps={{ danger: true, loading: remove.isPending }}
                okText="Delete"
                onConfirm={async () => {
                  await remove.mutateAsync(worker.id)
                  notificationService.success({ message: 'Worker deleted' })
                  navigate('/workers')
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

      <StatGrid
        loading={summary.isLoading}
        items={[
          { title: 'Tasks', value: s?.taskCount, hint: s && `${delivered} delivered` },
          {
            title: 'On time',
            value: s?.onTimeRate === null || s?.onTimeRate === undefined ? '-' : Math.round(s.onTimeRate * 100),
            suffix: s?.onTimeRate === null || s?.onTimeRate === undefined ? undefined : '%',
            hint: 'of delivered tasks with dates',
          },
          { title: 'Budget (PKR)', value: s?.workerBudgetPkr, precision: 0 },
          { title: 'Paid (PKR)', value: s?.workerPaidPkr, precision: 0, tone: 'good' },
          { title: 'Owed (PKR)', value: s?.workerUnpaidPkr, precision: 0, tone: s?.workerUnpaidPkr ? 'warn' : 'default' },
        ]}
      />

      <Tabs
        defaultActiveKey="tasks"
        items={[
          {
            key: 'tasks',
            label: `Tasks${s ? ` (${s.taskCount})` : ''}`,
            children: <EntityTasks scope={{ workerId: worker.id }} hide={['worker']} />,
          },
          {
            key: 'details',
            label: 'Details',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card title="Details">
                  <Descriptions column={{ xs: 1, sm: 2 }} size="small">
                    <Descriptions.Item label="Domains">{tags(worker.domains)}</Descriptions.Item>
                    <Descriptions.Item label="Specialties">{tags(worker.specialties)}</Descriptions.Item>
                    <Descriptions.Item label="Phone">{worker.phoneNumber || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Email">{worker.email || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Country">{worker.country || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Currency">{worker.currency || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Added">{formatDate(worker.createdAt)}</Descriptions.Item>
                    <Descriptions.Item label="Task types">
                      {s?.byType.length ? s.byType.map((t) => <Tag key={t.taskType}>{t.taskType} · {t.count}</Tag>) : '-'}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
                <Card title="Payment details">
                  {!worker.hasBankDetails ? (
                    <Typography.Text type="secondary">None saved</Typography.Text>
                  ) : canViewSecrets ? (
                    <BankDetails workerId={worker.id} />
                  ) : (
                    <Typography.Text type="secondary">Saved (admin only)</Typography.Text>
                  )}
                </Card>
                <Card title="Additional information">
                  {metadata.length ? (
                    <Descriptions column={1} size="small">
                      {metadata.map(([k, v]) => (
                        <Descriptions.Item key={k} label={k}>
                          {typeof v === 'string' ? v : JSON.stringify(v)}
                        </Descriptions.Item>
                      ))}
                    </Descriptions>
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing added" />
                  )}
                </Card>
              </Space>
            ),
          },
          {
            key: 'activity',
            label: 'History',
            children: (
              <Card>
                <ActivityList entity="worker" entityId={worker.id} />
              </Card>
            ),
          },
        ]}
      />

      <WorkerFormModal open={editOpen} onClose={() => setEditOpen(false)} worker={worker} />
      <TaskFormModal open={taskOpen} onClose={() => setTaskOpen(false)} template={{ worker, workerId: worker.id }} />
    </div>
  )
}
