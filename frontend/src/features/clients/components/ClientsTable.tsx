import { Link } from 'react-router-dom'
import { Space, Table, Tag } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { KeyOutlined } from '@ant-design/icons'
import type { Client, ClientFilters } from '../../../shared/types/client'
import type { FilterPatch } from '../../../shared/hooks/useUrlFilters'
import { useClients } from '../api'

interface ClientsTableProps {
  filters: ClientFilters
  onChange: (patch: FilterPatch<ClientFilters>) => void
  hideInstitute?: boolean
}

/** Clients list, used on the Clients page and an institute's page. */
export default function ClientsTable({ filters, onChange, hideInstitute }: ClientsTableProps) {
  const { data, isFetching } = useClients(filters)

  const columns: ColumnsType<Client> = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (name: string, c) => (
        <Space>
          <Link to={`/clients/${c.id}`} style={{ fontWeight: 600 }}>
            {name}
          </Link>
          {c.hasPortalCredentials && <KeyOutlined title="Has portal credentials" style={{ color: '#8c8c8c' }} />}
          {!c.isActive && <Tag>Archived</Tag>}
        </Space>
      ),
    },
    ...(hideInstitute
      ? []
      : [
          {
            title: 'Institute',
            key: 'institute',
            render: (_: unknown, c: Client) =>
              c.institute ? <Link to={`/institutes/${c.institute.id}`}>{c.institute.name}</Link> : '-',
          },
        ]),
    { title: 'Country', dataIndex: 'country', render: (v) => v || '-' },
    { title: 'Currency', dataIndex: 'currency', width: 100, render: (v) => (v ? <Tag>{v}</Tag> : '-') },
  ]

  return (
    <Table<Client>
      rowKey="id"
      columns={columns}
      dataSource={data?.clients}
      loading={isFetching}
      scroll={{ x: 600 }}
      locale={{ emptyText: 'No clients match' }}
      pagination={{
        current: filters.page ?? 1,
        pageSize: filters.limit ?? 10,
        total: data?.total ?? 0,
        showSizeChanger: true,
        showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} clients`,
      }}
      onChange={(p: TablePaginationConfig) => onChange({ page: p.current, limit: p.pageSize })}
    />
  )
}
