import { useMemo, useState } from 'react'
import { Button, Table } from 'antd'
import { BarChartOutlined, TableOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { formatMoney } from '../../../shared/utils/format'

export interface MonthlyPoint {
  month: string // YYYY-MM
  revenuePkr: number
  profitPkr: number
  taskCount: number
}

// Categorical slots 1 and 2, validated (light surface): CVD ΔE 24.7, contrast ≥ 3:1.
const SERIES = [
  { key: 'revenuePkr', label: 'Revenue', color: '#2a78d6' },
  { key: 'profitPkr', label: 'Profit', color: '#eb6834' },
] as const

const W = 640
const H = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 56 }
const BAR_W = 18
const BAR_GAP = 2 // surface gap between adjacent bars
const RADIUS = 4

/** "Nice" axis maximum and 4 tick steps. */
function niceScale(min: number, max: number) {
  const span = Math.max(max - min, 1)
  const raw = span / 4
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v))
  return { lo, hi: hi === lo ? lo + step : hi, ticks }
}

const short = (v: number) =>
  Math.abs(v) >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}M` : Math.abs(v) >= 1000 ? `${+(v / 1000).toFixed(1)}k` : String(v)

/** Bar with only the data-end (away from the baseline) rounded. */
function barPath(x: number, y0: number, y1: number, w: number) {
  const up = y1 < y0
  const h = Math.abs(y1 - y0)
  const r = Math.min(RADIUS, h, w / 2)
  if (h === 0) return ''
  if (up) {
    return `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 + r} V${y0} Z`
  }
  return `M${x},${y0} V${y1 - r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 - r} V${y0} Z`
}

export default function MonthlyChart({ data }: { data: MonthlyPoint[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)

  const { lo, hi, ticks } = useMemo(() => {
    const values = data.flatMap((d) => [d.revenuePkr, d.profitPkr])
    return niceScale(Math.min(0, ...values), Math.max(0, ...values))
  }, [data])

  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const y = (v: number) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH
  const colW = plotW / Math.max(data.length, 1)
  const groupW = SERIES.length * BAR_W + (SERIES.length - 1) * BAR_GAP
  const empty = data.every((d) => d.revenuePkr === 0 && d.profitPkr === 0)

  const legend = (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: 12, color: '#595959' }}>
      {SERIES.map((s) => (
        <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
          {s.label} (PKR)
        </span>
      ))}
      <Button
        size="small"
        type="text"
        icon={asTable ? <BarChartOutlined /> : <TableOutlined />}
        onClick={() => setAsTable((t) => !t)}
        style={{ marginLeft: 'auto' }}
      >
        {asTable ? 'Chart' : 'Table'}
      </Button>
    </div>
  )

  if (asTable) {
    return (
      <div>
        {legend}
        <Table
          size="small"
          rowKey="month"
          pagination={false}
          style={{ marginTop: 8 }}
          dataSource={data}
          columns={[
            { title: 'Month', dataIndex: 'month', render: (m: string) => dayjs(m + '-01').format('MMM YYYY') },
            { title: 'Tasks', dataIndex: 'taskCount', align: 'right' },
            { title: 'Revenue (PKR)', dataIndex: 'revenuePkr', align: 'right', render: (v: number) => formatMoney(v) },
            { title: 'Profit (PKR)', dataIndex: 'profitPkr', align: 'right', render: (v: number) => formatMoney(v) },
          ]}
        />
      </div>
    )
  }

  const hovered = hover !== null ? data[hover] : null

  return (
    <div style={{ position: 'relative' }}>
      {legend}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Revenue and profit per month, last 6 months"
        style={{ display: 'block', marginTop: 8, overflow: 'visible' }}
        onMouseLeave={() => setHover(null)}
      >
        {/* recessive grid + y labels */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#bfbfbf' : '#f0f0f0'} strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#8c8c8c">
              {short(t)}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const cx = PAD.left + colW * i + colW / 2
          const x0 = cx - groupW / 2
          return (
            <g key={d.month}>
              {/* hover band = hit target bigger than the bars */}
              <rect
                x={PAD.left + colW * i}
                y={PAD.top}
                width={colW}
                height={plotH}
                fill={hover === i ? '#f5f5f5' : 'transparent'}
                onMouseEnter={() => setHover(i)}
              />
              {SERIES.map((s, si) => (
                <path
                  key={s.key}
                  d={barPath(x0 + si * (BAR_W + BAR_GAP), y(0), y(d[s.key]), BAR_W)}
                  fill={s.color}
                  pointerEvents="none"
                />
              ))}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill="#595959">
                {dayjs(d.month + '-01').format('MMM')}
              </text>
            </g>
          )
        })}

        {empty && (
          <text x={PAD.left + plotW / 2} y={PAD.top + plotH / 2} textAnchor="middle" fontSize={12} fill="#8c8c8c">
            No tasks with deadlines in the last 6 months
          </text>
        )}
      </svg>

      {hovered && hover !== null && (
        <div
          style={{
            position: 'absolute',
            top: 28,
            left: `calc(${((PAD.left + colW * hover + colW / 2) / W) * 100}% + 12px)`,
            transform: hover >= data.length - 2 ? 'translateX(calc(-100% - 24px))' : undefined,
            background: '#fff',
            border: '1px solid #f0f0f0',
            borderRadius: 6,
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            padding: '6px 10px',
            fontSize: 12,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            color: '#262626',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 2 }}>
            {dayjs(hovered.month + '-01').format('MMMM YYYY')} · {hovered.taskCount} tasks
          </div>
          {SERIES.map((s) => (
            <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
              <span style={{ color: '#595959' }}>{s.label}</span>
              <span style={{ marginLeft: 'auto', paddingLeft: 12, fontVariantNumeric: 'tabular-nums' }}>
                {formatMoney(hovered[s.key])}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
