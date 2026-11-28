import { ReactNode } from 'react'
import { Card, Col, Row, Statistic } from 'antd'

export interface StatItem {
  title: ReactNode
  value?: number | string
  precision?: number
  suffix?: ReactNode
  /** Highlight a value that needs attention (e.g. money owed). */
  tone?: 'default' | 'good' | 'warn' | 'bad'
  hint?: ReactNode
}

const toneColor = { default: undefined, good: '#3f8600', warn: '#d48806', bad: '#cf1322' }

/** Row of compact number cards used at the top of detail pages. */
export default function StatGrid({ items, loading }: { items: StatItem[]; loading?: boolean }) {
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      {items.map((it, i) => (
        <Col key={i} xs={12} md={Math.max(4, Math.floor(24 / items.length))}>
          <Card size="small" style={{ height: '100%' }}>
            <Statistic
              title={it.title}
              value={it.value ?? 0}
              precision={it.precision}
              suffix={it.suffix}
              loading={loading}
              valueStyle={{ fontSize: 20, color: toneColor[it.tone ?? 'default'] }}
            />
            {it.hint && <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{it.hint}</div>}
          </Card>
        </Col>
      ))}
    </Row>
  )
}
