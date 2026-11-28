import { useMemo, useState } from 'react'
import { Select, Spin } from 'antd'
import type { SelectProps } from 'antd'
import { useDebounce } from '../../hooks/useDebounce'
import { useClients } from '../../../features/clients/api'
import { useWorkers } from '../../../features/workers/api'
import { useInstitutes } from '../../../features/institutes/api'

interface Option {
  id: number
  name: string
}

interface BaseProps extends Omit<SelectProps<number>, 'options' | 'onSearch' | 'filterOption'> {
  /** The currently selected record, so its label shows before any search. */
  initialOption?: Option | null
}

function RemoteSelect({
  results,
  loading,
  onSearch,
  initialOption,
  ...props
}: BaseProps & { results: Option[]; loading: boolean; onSearch: (v: string) => void }) {
  const options = useMemo(() => {
    const list = [...results]
    if (initialOption && !list.some((o) => o.id === initialOption.id)) list.unshift(initialOption)
    return list.map((o) => ({ value: o.id, label: o.name }))
  }, [results, initialOption])

  return (
    <Select<number>
      showSearch
      allowClear
      filterOption={false}
      onSearch={onSearch}
      notFoundContent={loading ? <Spin size="small" /> : 'No matches'}
      options={options}
      {...props}
    />
  )
}

function useSearchState() {
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search, 300)
  return { search: debounced, setSearch }
}

export function ClientSelect(props: BaseProps) {
  const { search, setSearch } = useSearchState()
  const { data, isFetching } = useClients({ name: search || undefined, limit: 20 })
  return (
    <RemoteSelect
      placeholder="Search client…"
      {...props}
      results={data?.clients ?? []}
      loading={isFetching}
      onSearch={setSearch}
    />
  )
}

export function WorkerSelect(props: BaseProps) {
  const { search, setSearch } = useSearchState()
  const { data, isFetching } = useWorkers({ name: search || undefined, limit: 20 })
  return (
    <RemoteSelect
      placeholder="Search worker…"
      {...props}
      results={data?.workers ?? []}
      loading={isFetching}
      onSearch={setSearch}
    />
  )
}

export function InstituteSelect(props: BaseProps) {
  const { search, setSearch } = useSearchState()
  const { data, isFetching } = useInstitutes({ name: search || undefined, limit: 20 })
  return (
    <RemoteSelect
      placeholder="Search institute…"
      {...props}
      results={data?.institutes ?? []}
      loading={isFetching}
      onSearch={setSearch}
    />
  )
}
