import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Descriptions, Empty, Popconfirm, Result, Segmented, Skeleton, Space, Tabs } from 'antd'
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import StatGrid from '../../../shared/components/common/StatGrid'
import SearchInput from '../../../shared/components/form/SearchInput'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { notificationService } from '../../../shared/utils/notification'
import { formatDate } from '../../../shared/utils/format'
import type { ClientFilters } from '../../../shared/types/client'
import EntityTasks from '../../tasks/components/EntityTasks'
import ClientsTable from '../../clients/components/ClientsTable'
import { useDeleteInstitute, useInstitute, useInstituteSummary } from '../api'
import InstituteFormModal from './InstituteFormModal'

function InstituteClients({ instituteId }: { instituteId: number }) {
  const [filters, setFilters] = useState<ClientFilters>({ page: 1, limit: 10, active: 'all' })
  return (
    <Card>
      <Space wrap style={{ marginBottom: 12 }}>
        <SearchInput
          icon
          placeholder="Client name"
          value={filters.name ?? ''}
          onChange={(v) => setFilters((f) => ({ ...f, name: v || undefined, page: 1 }))}
          style={{ width: 200 }}
        />
        <Segmented
          size="small"
          value={filters.active ?? 'all'}
          onChange={(v) => setFilters((f) => ({ ...f, active: v as ClientFilters['active'], page: 1 }))}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Active', value: 'true' },
            { label: 'Archived', value: 'false' },
          ]}
        />
      </Space>
      <ClientsTable
        hideInstitute
        filters={{ ...filters, instituteId }}
        onChange={(p) => setFilters((f) => ({ ...f, ...p }) as ClientFilters)}
      />
    </Card>
  )
}

export default function InstituteDetailPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { canEdit, canDelete } = usePermissions()
  const { data: institute, isLoading, isError } = useInstitute(id)
  const summary = useInstituteSummary(id)
  const remove = useDeleteInstitute()
  const [editOpen, setEditOpen] = useState(false)

  if (isLoading) return <Card><Skeleton active /></Card>
  if (isError || !institute) {
    return <Result status="404" title="Institute not found" extra={<Link to="/institutes">Back to institutes</Link>} />
  }

  const s = summary.data
  const metadata = Object.entries(institute.metadata ?? {})

  return (
    <div>
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/institutes')} style={{ padding: 0, marginBottom: 8 }}>
        Institutes
      </Button>
      <PageHeader
        title={institute.name}
        subtitle={institute.country || 'Institute'}
        extra={
          <>
            {canEdit && (
              <Button icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            )}
            {canDelete && (
              <Popconfirm
                title="Delete this institute?"
                description="Its clients will stay, with no institute set."
                okButtonProps={{ danger: true, loading: remove.isPending }}
                okText="Delete"
                onConfirm={async () => {
                  await remove.mutateAsync(institute.id)
                  notificationService.success({ message: 'Institute deleted' })
                  navigate('/institutes')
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
          { title: 'Clients', value: s?.clientCount },
          {
            title: 'Tasks',
            value: s?.taskCount,
            hint: s && (s.overdueCount ? `${s.overdueCount} overdue` : `${s.dueSoonCount} due this week`),
          },
          { title: 'Billed (PKR)', value: s?.billedPkr, precision: 0 },
          { title: 'Outstanding (PKR)', value: s?.outstandingPkr, precision: 0, tone: s?.outstandingPkr ? 'bad' : 'default' },
          { title: 'Profit (PKR)', value: s?.profitPkr, precision: 0 },
        ]}
      />

      <Tabs
        defaultActiveKey="clients"
        items={[
          {
            key: 'clients',
            label: `Clients${s?.clientCount !== undefined ? ` (${s.clientCount})` : ''}`,
            children: <InstituteClients instituteId={institute.id} />,
          },
          {
            key: 'tasks',
            label: `Tasks${s ? ` (${s.taskCount})` : ''}`,
            children: <EntityTasks scope={{ instituteId: institute.id }} />,
          },
          {
            key: 'details',
            label: 'Details',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card title="Details">
                  <Descriptions column={{ xs: 1, sm: 2 }} size="small">
                    <Descriptions.Item label="Country">{institute.country || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Added">{formatDate(institute.createdAt)}</Descriptions.Item>
                  </Descriptions>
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
        ]}
      />

      <InstituteFormModal open={editOpen} onClose={() => setEditOpen(false)} institute={institute} />
    </div>
  )
}
