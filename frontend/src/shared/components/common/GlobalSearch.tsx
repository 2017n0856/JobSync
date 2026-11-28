import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Empty, Input, List, Modal, Spin, Tag, Typography } from 'antd'
import type { InputRef } from 'antd'
import { BankOutlined, FileTextOutlined, SearchOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons'
import { useDebounce } from '../../hooks/useDebounce'
import { useClients } from '../../../features/clients/api'
import { useWorkers } from '../../../features/workers/api'
import { useInstitutes } from '../../../features/institutes/api'
import { useTasks } from '../../../features/tasks/api'

interface Hit {
  key: string
  kind: 'Task' | 'Client' | 'Worker' | 'Institute'
  title: string
  sub?: string
  to: string
}

const ICON = {
  Task: <FileTextOutlined />,
  Client: <UserOutlined />,
  Worker: <TeamOutlined />,
  Institute: <BankOutlined />,
}

/** Ctrl/Cmd+K: find any client, worker, institute or task by name. */
export default function GlobalSearch() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<InputRef>(null)
  const q = useDebounce(text.trim(), 250)
  const enabled = open && q.length >= 2

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const clients = useClients({ name: q, limit: 5, active: 'all' }, { enabled })
  const workers = useWorkers({ name: q, limit: 5, active: 'all' }, { enabled })
  const institutes = useInstitutes({ name: q, limit: 5 }, { enabled })
  const tasks = useTasks({ name: q, limit: 6, sortBy: 'deadlineDate', sortOrder: 'DESC' }, { enabled })
  const loading = enabled && [clients, workers, institutes, tasks].some((r) => r.isFetching)

  const hits: Hit[] = useMemo(() => {
    if (!enabled) return []
    return [
      ...(clients.data?.clients ?? []).map((c) => ({
        key: `c${c.id}`, kind: 'Client' as const, title: c.name, sub: c.institute?.name ?? undefined, to: `/clients/${c.id}`,
      })),
      ...(workers.data?.workers ?? []).map((w) => ({
        key: `w${w.id}`, kind: 'Worker' as const, title: w.name, sub: w.qualification ?? undefined, to: `/workers/${w.id}`,
      })),
      ...(institutes.data?.institutes ?? []).map((i) => ({
        key: `i${i.id}`, kind: 'Institute' as const, title: i.name, sub: i.country ?? undefined, to: `/institutes/${i.id}`,
      })),
      ...(tasks.data?.tasks ?? []).map((t) => ({
        key: `t${t.id}`, kind: 'Task' as const, title: t.name, sub: [t.client?.name, t.deadlineDate].filter(Boolean).join(' · '), to: `/tasks/${t.id}`,
      })),
    ]
  }, [enabled, clients.data, workers.data, institutes.data, tasks.data])

  useEffect(() => setActive(0), [q])

  // AntD moves focus to the dialog while it animates in; put it in the search box afterwards.
  useEffect(() => {
    if (!open) return
    const timers = [50, 300].map((ms) => setTimeout(() => inputRef.current?.focus(), ms))
    return () => timers.forEach(clearTimeout)
  }, [open])

  const go = (hit?: Hit) => {
    if (!hit) return
    setOpen(false)
    setText('')
    navigate(hit.to)
  }

  return (
    <>
      <button type="button" className="global-search-trigger" onClick={() => setOpen(true)} aria-label="Search (Ctrl+K)">
        <SearchOutlined />
        <span>Search</span>
        <kbd>Ctrl K</kbd>
      </button>
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        closable={false}
        width={560}
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        <Input
          ref={inputRef}
          size="large"
          variant="borderless"
          prefix={<SearchOutlined />}
          suffix={loading ? <Spin size="small" /> : null}
          placeholder="Search clients, workers, institutes, tasks…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
            if (e.key === 'Enter') go(hits[active])
          }}
          style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}
        />
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {q.length < 2 ? (
            <Typography.Paragraph type="secondary" style={{ padding: 16, margin: 0 }}>
              Type at least 2 letters. Use ↑ ↓ and Enter.
            </Typography.Paragraph>
          ) : hits.length === 0 && !loading ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matches" style={{ padding: 16 }} />
          ) : (
            <List
              dataSource={hits}
              renderItem={(h, i) => (
                <List.Item
                  onClick={() => go(h)}
                  onMouseEnter={() => setActive(i)}
                  style={{ padding: '8px 16px', cursor: 'pointer', background: i === active ? '#e6f4ff' : undefined }}
                >
                  <List.Item.Meta
                    avatar={ICON[h.kind]}
                    title={h.title}
                    description={h.sub}
                  />
                  <Tag>{h.kind}</Tag>
                </List.Item>
              )}
            />
          )}
        </div>
      </Modal>
    </>
  )
}
