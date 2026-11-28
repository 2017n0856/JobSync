import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import type { InputProps } from 'antd'
import { SearchOutlined } from '@ant-design/icons'

interface SearchInputProps extends Omit<InputProps, 'value' | 'onChange'> {
  value?: string
  /** Called with the trimmed text after the user stops typing (or '' when cleared). */
  onChange: (value: string) => void
  delay?: number
  icon?: boolean
}

/**
 * Text input that reports changes after a short pause, so typing doesn't fire
 * a request per keystroke. Follows `value` when it changes from outside
 * (e.g. "Clear filters").
 */
export default function SearchInput({ value = '', onChange, delay = 400, icon = false, ...rest }: SearchInputProps) {
  const [text, setText] = useState(value)
  const lastSent = useRef(value)

  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value
      setText(value)
    }
  }, [value])

  useEffect(() => {
    const trimmed = text.trim()
    if (trimmed === lastSent.current) return
    const id = setTimeout(() => {
      lastSent.current = trimmed
      onChange(trimmed)
    }, delay)
    return () => clearTimeout(id)
  }, [text, delay, onChange])

  return (
    <Input
      allowClear
      prefix={icon ? <SearchOutlined /> : undefined}
      value={text}
      onChange={(e) => setText(e.target.value)}
      {...rest}
    />
  )
}
