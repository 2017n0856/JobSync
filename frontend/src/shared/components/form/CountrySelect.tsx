import { Select } from 'antd'
import type { SelectProps } from 'antd'
import { Country } from '../../types/enums'

const OPTIONS = Object.values(Country)
  .sort((a, b) => a.localeCompare(b))
  .map((c) => ({ value: c, label: c }))

/** Country dropdown (searchable). Used in every form and filter that has a country. */
export default function CountrySelect(props: Omit<SelectProps<string>, 'options'>) {
  return <Select<string> allowClear showSearch placeholder="Country" optionFilterProp="label" options={OPTIONS} {...props} />
}
