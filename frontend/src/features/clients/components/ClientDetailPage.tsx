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
import { formatDate, formatMoney } from '../../../shared/utils/format'
import EntityTasks from '../../tasks/components/EntityTasks'
import ActivityList from '../../audit/ActivityList'
import TaskFormModal from '../../tasks/components/TaskFormModal'
import { useClient, useClientCredentials, useClientSummary, useDeleteClient, useSaveClient } from '../api'
import ClientFormModal from './ClientFormModal'

function PortalCredentials({ clientId, portalUrl }: { clientId: number; portalUrl?: string | null }) {
  const [revealed, setRevealed] = useState(false)
  const { data, isFetching } = useClientCredentials(clientId, revealed)

  return (
    <Descriptions column={1} size="small" bordered>
      <Descriptions.Item label="Portal URL">{portalUrl || '-'}</Descriptions.Item>
      <Descriptions.Item label="Username">
        {revealed ? <Typography.Text copyable={!!data?.portalUsername}>{data?.portalUsername || '-'}</Typography.Text> : '••••••••'}
      </Descriptions.Item>
      <Descriptions.Item label="Password">
        <Space>
          {revealed ? <Typography.Text copyable={!!data?.portalPassword}>{data?.portalPassword || '-'}</Typography.Text> : '••••••••'}
          <Button
            size="small"
            icon={revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            loading={isFetching}
            onClick={() => setRevealed((r) => !r)}
          >
            {revealed ? 'Hide' : 'Reveal'}
          </Button>
        </Space>
      </Descriptions.Item>
    </Descriptions>
  )
}

export default function ClientDetailPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { canCreate, canEdit, canDelete, canViewSecrets } = usePermissions()
  const { data: client, isLoading, isError } = useClient(id)
  const summary = useClientSummary(id)
  const remove = useDeleteClient()
  const save = useSaveClient()
  const [editOpen, setEditOpen] = useState(false)
  const [taskOpen, setTaskOpen] = useState(false)

  if (isLoading) return <Card><Skeleton active /></Card>
  if (isError || !client) {
    return <Result status="404" title="Client not found" extra={<Link to="/clients">Back to clients</Link>} />
  }

  const s = summary.data
  const metadata = Object.entries(client.metadata ?? {})

  const toggleArchive = async () => {
    await save.mutateAsync({ id: client.id, data: { isActive: !client.isActive } })
    notificationService.success({ message: client.isActive ? 'Client archived' : 'Client restored' })
  }

  return (
    <div>
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/clients')} style={{ padding: 0, marginBottom: 8 }}>
        Clients
      </Button>
      <PageHeader
        title={
          <Space>
            {client.name}
            {!client.isActive && <Tag>Archived</Tag>}
          </Space>
        }
        subtitle={client.institute ? <Link to={`/institutes/${client.institute.id}`}>{client.institute.name}</Link> : 'Client'}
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
              <Button icon={client.isActive ? <InboxOutlined /> : <UndoOutlined />} loading={save.isPending} onClick={toggleArchive}>
                {client.isActive ? 'Archive' : 'Restore'}
              </Button>
            )}
            {canDelete && (
              <Popconfirm
                title="Delete this client?"
                description="Clients that have tasks can't be deleted. Archive them instead."
                okButtonProps={{ danger: true, loading: remove.isPending }}
                okText="Delete"
                onConfirm={async () => {
                  await remove.mutateAsync(client.id)
                  notificationService.success({ message: 'Client deleted' })
                  navigate('/clients')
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
          {
            title: 'Tasks',
            value: s?.taskCount,
            hint: s && (s.overdueCount ? `${s.overdueCount} overdue` : `${s.dueSoonCount} due this week`),
          },
          { title: 'Billed (PKR)', value: s?.billedPkr, precision: 0 },
          { title: 'Received (PKR)', value: s?.receivedPkr, precision: 0, tone: 'good' },
          { title: 'Outstanding (PKR)', value: s?.outstandingPkr, precision: 0, tone: s?.outstandingPkr ? 'bad' : 'default' },
          {
            title: 'Profit (PKR)',
            value: s?.profitPkr,
            precision: 0,
            hint: s?.billedByCurrency.length
              ? s.billedByCurrency.map((c) => formatMoney(c.amount, c.currency)).join(' · ')
              : undefined,
          },
        ]}
      />

      <Tabs
        defaultActiveKey="tasks"
        items={[
          {
            key: 'tasks',
            label: `Tasks${s ? ` (${s.taskCount})` : ''}`,
            children: <EntityTasks scope={{ clientId: client.id }} hide={['client']} />,
          },
          {
            key: 'details',
            label: 'Details',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card title="Details">
                  <Descriptions column={{ xs: 1, sm: 2 }} size="small">
                    <Descriptions.Item label="Country">{client.country || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Default currency">{client.currency ? <Tag>{client.currency}</Tag> : '-'}</Descriptions.Item>
                    <Descriptions.Item label="Email">{client.email || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Phone">{client.phoneNumber || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Added">{formatDate(client.createdAt)}</Descriptions.Item>
                    <Descriptions.Item label="Deadlines">
                      {s?.firstDeadline ? `${formatDate(s.firstDeadline)} – ${formatDate(s.lastDeadline)}` : '-'}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
                <Card title="Student portal">
                  {canViewSecrets && client.hasPortalCredentials ? (
                    <PortalCredentials clientId={client.id} portalUrl={client.portalUrl} />
                  ) : (
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="Portal URL">{client.portalUrl || '-'}</Descriptions.Item>
                      <Descriptions.Item label="Credentials">
                        {client.hasPortalCredentials ? 'Saved (admin only)' : 'None saved'}
                      </Descriptions.Item>
                    </Descriptions>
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
                <ActivityList entity="client" entityId={client.id} />
              </Card>
            ),
          },
        ]}
      />

      <ClientFormModal open={editOpen} onClose={() => setEditOpen(false)} client={client} />
      <TaskFormModal
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        template={{ client, clientId: client.id, currency: client.currency ?? undefined }}
      />
    </div>
  )
}
