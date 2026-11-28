import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Space, Table } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import CountrySelect from '../../../shared/components/form/CountrySelect'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import type { Institute } from '../../../shared/types/institute'
import { useInstitutes } from '../api'
import InstituteFormModal from './InstituteFormModal'

export default function InstitutesPage() {
  const { canCreate } = usePermissions()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState({ name: '', country: '' })
  const debounced = useDebounce(search, 400)
  const [createOpen, setCreateOpen] = useState(false)

  // Backend requires at least 2 characters for these filters.
  const term = (v: string) => (v.trim().length >= 2 ? v.trim() : undefined)
  const { data, isFetching } = useInstitutes({
    name: term(debounced.name),
    country: term(debounced.country),
    page,
    limit,
  })

  const updateSearch = (key: keyof typeof search) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch((s) => ({ ...s, [key]: e.target.value }))
    setPage(1)
  }

  const columns: ColumnsType<Institute> = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (name: string, i) => (
        <Link to={`/institutes/${i.id}`} style={{ fontWeight: 600 }}>
          {name}
        </Link>
      ),
    },
    { title: 'Country', dataIndex: 'country', render: (v) => v || '-' },
  ]

  return (
    <div>
      <PageHeader
        title="Institutes"
        subtitle="Universities and colleges your clients study at."
        extra={
          canCreate && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Add institute
            </Button>
          )
        }
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Name" value={search.name} onChange={updateSearch('name')} style={{ width: 220 }} />
          <CountrySelect
            value={search.country || undefined}
            onChange={(v) => {
              setSearch((s) => ({ ...s, country: v ?? '' }))
              setPage(1)
            }}
            style={{ width: 200 }}
          />
        </Space>
      </Card>

      <Card>
        <Table<Institute>
          rowKey="id"
          columns={columns}
          dataSource={data?.institutes}
          loading={isFetching}
          pagination={{
            current: page,
            pageSize: limit,
            total: data?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} institutes`,
          }}
          onChange={(p: TablePaginationConfig) => {
            setPage(p.current ?? 1)
            setLimit(p.pageSize ?? 10)
          }}
        />
      </Card>

      <InstituteFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
