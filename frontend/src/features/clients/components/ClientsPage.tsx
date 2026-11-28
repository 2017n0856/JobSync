import { useState } from 'react'
import { Button, Card, Segmented, Space, Tag } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import SearchInput from '../../../shared/components/form/SearchInput'
import CountrySelect from '../../../shared/components/form/CountrySelect'
import { InstituteSelect } from '../../../shared/components/form/RemoteSelect'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters'
import type { ClientFilters } from '../../../shared/types/client'
import { useInstitute } from '../../institutes/api'
import ClientFormModal from './ClientFormModal'
import ClientsTable from './ClientsTable'

type Filters = ClientFilters & Record<string, string | number | undefined>

export default function ClientsPage() {
  const { canCreate } = usePermissions()
  const [createOpen, setCreateOpen] = useState(false)
  const { filters, setFilters } = useUrlFilters<Filters>(['page', 'limit', 'instituteId'], { page: 1, limit: 10 })
  const institute = useInstitute(filters.instituteId ?? NaN)

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Students you do work for."
        extra={
          canCreate && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Add client
            </Button>
          )
        }
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap size={[8, 8]}>
          <SearchInput
            icon
            placeholder="Name"
            value={filters.name ?? ''}
            onChange={(v) => setFilters({ name: v || undefined })}
            style={{ width: 200 }}
          />
          <InstituteSelect
            placeholder="Institute"
            value={filters.instituteId}
            initialOption={institute.data}
            onChange={(v) => setFilters({ instituteId: v })}
            style={{ width: 200 }}
          />
          <CountrySelect
            value={filters.country}
            onChange={(v) => setFilters({ country: v || undefined })}
            style={{ width: 180 }}
          />
          <Tag.CheckableTag
            checked={filters.hasPendingPayment === 'true'}
            onChange={(on) => setFilters({ hasPendingPayment: on ? 'true' : undefined })}
          >
            Owes money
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
        <ClientsTable filters={filters} onChange={(p) => setFilters(p, { resetPage: false })} />
      </Card>

      <ClientFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
