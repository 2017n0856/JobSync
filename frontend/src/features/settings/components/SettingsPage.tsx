import { useEffect, useState } from 'react'
import { Alert, Button, Card, Form, Input, InputNumber, Select, Skeleton, Space, Table, Typography } from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { notificationService } from '../../../shared/utils/notification'
import { useAuthStore } from '../../../app/store/authStore'
import { Currency, Role } from '../../../shared/types/enums'
import { useChangeOwnPassword } from '../../users/api'
import { useLiveRates, useSaveSettings, useSettings } from '../api'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const FOREIGN = Object.values(Currency).filter((c) => c !== Currency.PKR)

function TaskTypesCard({ types, canEdit }: { types: string[]; canEdit: boolean }) {
  const [value, setValue] = useState(types)
  const save = useSaveSettings()
  useEffect(() => setValue(types), [types])
  const dirty = value.join('|') !== types.join('|')

  return (
    <Card
      title="Task types"
      extra={
        canEdit && (
          <Button
            type="primary"
            icon={<SaveOutlined />}
            disabled={!dirty || value.length === 0}
            loading={save.isPending}
            onClick={async () => {
              await save.mutateAsync({ taskTypes: value })
              notificationService.success({ message: 'Task types saved' })
            }}
          >
            Save
          </Button>
        )
      }
    >
      <Select
        mode="tags"
        value={value}
        onChange={setValue}
        disabled={!canEdit}
        style={{ width: '100%' }}
        tokenSeparators={[',']}
        placeholder="Type a task type and press Enter"
        open={false}
        suffixIcon={null}
      />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
        These appear in the task form and filters. Removing a type doesn't change tasks that already use it.
      </Typography.Paragraph>
    </Card>
  )
}

function ExchangeRatesCard({ rates, canEdit }: { rates: Record<string, number>; canEdit: boolean }) {
  const [value, setValue] = useState<Record<string, number | null>>(rates)
  const save = useSaveSettings()
  const live = useLiveRates()
  useEffect(() => setValue(rates), [rates])
  const dirty = FOREIGN.some((c) => (value[c] ?? null) !== (rates[c] ?? null))

  return (
    <Card
      title="Exchange rates to PKR"
      extra={
        canEdit && (
          <Button
            type="primary"
            icon={<SaveOutlined />}
            disabled={!dirty}
            loading={save.isPending}
            onClick={async () => {
              await save.mutateAsync({ exchangeRates: value })
              notificationService.success({ message: 'Exchange rates saved' })
            }}
          >
            Save
          </Button>
        )
      }
    >
      <Table
        size="small"
        rowKey="currency"
        pagination={false}
        dataSource={FOREIGN.map((currency) => ({ currency }))}
        columns={[
          { title: 'Currency', dataIndex: 'currency', width: 90 },
          {
            title: 'Live today',
            key: 'live',
            render: (_, { currency }) =>
              live.data?.rates[currency] ? (
                <strong>{live.data.rates[currency].toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
              ) : (
                <Typography.Text type="secondary">{live.isLoading ? '…' : 'n/a'}</Typography.Text>
              ),
          },
          {
            title: 'Fallback (manual)',
            key: 'rate',
            render: (_, { currency }) => (
              <InputNumber
                min={0.0001}
                precision={2}
                value={value[currency] ?? null}
                disabled={!canEdit}
                placeholder="not set"
                onChange={(v) => setValue((r) => ({ ...r, [currency]: v }))}
                style={{ width: '100%', maxWidth: 180 }}
                aria-label={`PKR per ${currency}`}
              />
            ),
          },
        ]}
      />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
        PKR for 1 unit. New tasks use the <strong>live</strong> rate at the moment they're saved, and each task keeps
        that rate, so a 20 USD task at 280 and a later one at 290 each stay as they were. The manual rate is only
        used if live rates can't be reached.{' '}
        {live.data?.error
          ? `Live rates unavailable right now (${live.data.error}).`
          : live.data?.providerUpdatedAt
            ? `Live rates updated ${dayjs(live.data.providerUpdatedAt).fromNow()} (open.er-api.com).`
            : ''}
      </Typography.Paragraph>
    </Card>
  )
}

function MyPasswordCard() {
  const user = useAuthStore((s) => s.user)
  const change = useChangeOwnPassword()
  const [form] = Form.useForm()
  if (!user) return null

  return (
    <Card title="My password">
      {user.role === Role.VIEWER ? (
        <Alert type="info" showIcon message="Viewers can't change their password here. Ask an admin to reset it." />
      ) : (
        <Form
          form={form}
          layout="vertical"
          style={{ maxWidth: 360 }}
          onFinish={async (v) => {
            await change.mutateAsync({ id: Number(user.id), currentPassword: v.currentPassword, newPassword: v.newPassword })
            notificationService.success({ message: 'Password changed' })
            form.resetFields()
          }}
        >
          <Form.Item name="currentPassword" label="Current password" rules={[{ required: true }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item name="newPassword" label="New password" rules={[{ required: true, min: 8 }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirm"
            label="Repeat new password"
            dependencies={['newPassword']}
            rules={[
              { required: true },
              ({ getFieldValue }) => ({
                validator: (_, v) =>
                  !v || v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error("Passwords don't match")),
              }),
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={change.isPending}>
            Change password
          </Button>
        </Form>
      )}
    </Card>
  )
}

export default function SettingsPage() {
  const { isAdmin } = usePermissions()
  const { data, isLoading } = useSettings()

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle={isAdmin ? 'Task types and exchange rates.' : 'Only admins can change these.'}
      />
      {isLoading || !data ? (
        <Card><Skeleton active /></Card>
      ) : (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <TaskTypesCard types={data.taskTypes} canEdit={isAdmin} />
          <ExchangeRatesCard rates={data.exchangeRates} canEdit={isAdmin} />
          <MyPasswordCard />
        </Space>
      )}
    </div>
  )
}
