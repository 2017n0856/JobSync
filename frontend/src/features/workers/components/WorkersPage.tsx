import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Segmented, Space, Table, Tag } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { PlusOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import SearchInput from '../../../shared/components/form/SearchInput'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters'
import type { Worker, WorkerFilters } from '../../../shared/types/worker'
import { useWorkers } from '../api'
import WorkerFormModal from './WorkerFormModal'

type Filters = WorkerFilters & Record<string, string | number | undefined>

const tags = (list?: string[]) => (list?.length ? list.map((t) => <Tag key={t}>{t}</Tag>) : '-')

export default function WorkersPage() {
  const { canCreate } = usePermissions()
  const [createOpen, setCreateOpen] = useState(false)
  const { filters, setFilters } = useUrlFilters<Filters>(['page', 'limit'], { page: 1, limit: 10 })
  const { data, isFetching } = useWorkers(filters)

  const columns: ColumnsType<Worker> = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (name: string, w) => (
        <Space>
          <Link to={`/workers/${w.id}`} style={{ fontWeight: 600 }}>
            {name}
          </Link>
          {w.isSelf && <Tag color="purple">Me</Tag>}
          {!w.isActive && <Tag>Archived</Tag>}
        </Space>
      ),
    },
    { title: 'Qualification', dataIndex: 'qualification', render: (v) => v || '-' },
    { title: 'Domains', dataIndex: 'domains', render: tags },
    { title: 'Specialties', dataIndex: 'specialties', render: tags },
    { title: 'Phone', dataIndex: 'phoneNumber', render: (v) => v || '-' },
  ]

  return (
    <div>
      <PageHeader
        title="Workers"
        subtitle="Helpers who do the work."
        extra={
          canCreate && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Add worker
            </Button>
          )
        }
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap size={[8, 8]}>
          <SearchInput icon placeholder="Name" value={filters.name ?? ''} onChange={(v) => setFilters({ name: v || undefined })} style={{ width: 180 }} />
          <SearchInput placeholder="Domain" value={filters.domain ?? ''} onChange={(v) => setFilters({ domain: v || undefined })} style={{ width: 150 }} />
          <SearchInput placeholder="Specialty" value={filters.specialty ?? ''} onChange={(v) => setFilters({ specialty: v || undefined })} style={{ width: 150 }} />
          <SearchInput placeholder="Qualification" value={filters.qualification ?? ''} onChange={(v) => setFilters({ qualification: v || undefined })} style={{ width: 150 }} />
          <Tag.CheckableTag
            checked={filters.hasUnpaid === 'true'}
            onChange={(on) => setFilters({ hasUnpaid: on ? 'true' : undefined })}
          >
            Owed money
          </Tag.CheckableTag>
          <Segmented
            size="small"
            value={filters.active ?? 'true'}
            onChange={(v) => setFilters({ active: v === 'true' ? undefined : (v as Filters['active']) })}
            options={[
              { label: 'Active', value: 'true' },
              { label: 'Archived', value: 'false' },
              { label: 'All', value: 'all' },
            ]}
          />
        </Space>
      </Card>

      <Card>
        <Table<Worker>
          rowKey="id"
          columns={columns}
          dataSource={data?.workers}
          loading={isFetching}
          scroll={{ x: 800 }}
          locale={{ emptyText: 'No workers match' }}
          pagination={{
            current: filters.page ?? 1,
            pageSize: filters.limit ?? 10,
            total: data?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} workers`,
          }}
          onChange={(p: TablePaginationConfig) => setFilters({ page: p.current, limit: p.pageSize }, { resetPage: false })}
        />
      </Card>

      <WorkerFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
