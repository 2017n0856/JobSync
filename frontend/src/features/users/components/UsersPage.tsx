import { useState } from 'react'
import { Button, Card, Form, Input, Modal, Popconfirm, Result, Select, Space, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons'
import PageHeader from '../../../shared/components/common/PageHeader'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { notificationService } from '../../../shared/utils/notification'
import { useAuthStore } from '../../../app/store/authStore'
import { Role } from '../../../shared/types/enums'
import { AppUser, NewUser, useCreateUser, useDeleteUser, useResetPassword, useUpdateUser, useUsers } from '../api'

const ROLE_OPTIONS = [
  { value: Role.ADMIN, label: 'Admin', hint: 'everything' },
  { value: Role.EDITOR, label: 'Editor', hint: 'view + edit, no create/delete' },
  { value: Role.VIEWER, label: 'Viewer', hint: 'view only' },
]
const ROLE_COLOR: Record<Role, string> = { admin: 'red', editor: 'blue', viewer: 'default' }

function CreateUserModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form] = Form.useForm<NewUser>()
  const create = useCreateUser()
  return (
    <Modal
      title="New user"
      open={open}
      onCancel={onClose}
      okText="Create"
      confirmLoading={create.isPending}
      destroyOnHidden
      onOk={async () => {
        const v = await form.validateFields()
        await create.mutateAsync({ ...v, email: v.email || undefined, phoneNumber: v.phoneNumber || undefined })
        notificationService.success({ message: 'User created', description: v.username })
        form.resetFields()
        onClose()
      }}
    >
      <Form form={form} layout="vertical" initialValues={{ role: Role.VIEWER }} requiredMark="optional">
        <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 100 }]}>
          <Input autoFocus />
        </Form.Item>
        <Form.Item
          name="username"
          label="Username"
          rules={[
            { required: true, min: 3, max: 50 },
            { pattern: /^[a-zA-Z0-9_]+$/, message: 'Letters, numbers and _ only' },
          ]}
        >
          <Input autoComplete="off" />
        </Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true, min: 8 }]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="role" label="Role" rules={[{ required: true }]}>
          <Select options={ROLE_OPTIONS.map((r) => ({ value: r.value, label: `${r.label} · ${r.hint}` }))} />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  )
}

function ResetPasswordModal({ user, onClose }: { user: AppUser | null; onClose: () => void }) {
  const [form] = Form.useForm<{ newPassword: string }>()
  const reset = useResetPassword()
  return (
    <Modal
      title={`Reset password for ${user?.username}`}
      open={!!user}
      onCancel={onClose}
      okText="Set password"
      confirmLoading={reset.isPending}
      destroyOnHidden
      onOk={async () => {
        const { newPassword } = await form.validateFields()
        await reset.mutateAsync({ id: user!.id, newPassword })
        notificationService.success({ message: 'Password reset', description: 'Share it with the user privately.' })
        form.resetFields()
        onClose()
      }}
    >
      <Form form={form} layout="vertical">
        <Form.Item name="newPassword" label="New password" rules={[{ required: true, min: 8 }]}>
          <Input.Password autoFocus autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default function UsersPage() {
  const { isAdmin } = usePermissions()
  const meId = Number(useAuthStore((s) => s.user?.id))
  const { data, isLoading } = useUsers(isAdmin)
  const update = useUpdateUser()
  const remove = useDeleteUser()
  const [createOpen, setCreateOpen] = useState(false)
  const [resetFor, setResetFor] = useState<AppUser | null>(null)

  if (!isAdmin) return <Result status="403" title="Admins only" subTitle="Ask an admin to manage users." />

  const columns: ColumnsType<AppUser> = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (name: string, u) => (
        <Space>
          <strong>{name}</strong>
          {u.id === meId && <Tag>You</Tag>}
        </Space>
      ),
    },
    { title: 'Username', dataIndex: 'username' },
    { title: 'Email', dataIndex: 'email', render: (v) => v || '-' },
    {
      title: 'Role',
      dataIndex: 'role',
      width: 150,
      render: (role: Role, u) =>
        u.id === meId ? (
          <Tag color={ROLE_COLOR[role]}>{role}</Tag>
        ) : (
          <Select
            size="small"
            value={role}
            style={{ width: 120 }}
            disabled={update.isPending && update.variables?.id === u.id}
            onChange={async (newRole) => {
              await update.mutateAsync({ id: u.id, data: { role: newRole } })
              notificationService.success({ message: `${u.username} is now ${newRole}` })
            }}
            options={ROLE_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
          />
        ),
    },
    {
      title: '',
      key: 'actions',
      width: 210,
      render: (_, u) => (
        <Space>
          <Button size="small" icon={<KeyOutlined />} onClick={() => setResetFor(u)}>
            Reset password
          </Button>
          {u.id !== meId && (
            <Popconfirm
              title={`Delete ${u.username}?`}
              okText="Delete"
              okButtonProps={{ danger: true, loading: remove.isPending }}
              onConfirm={async () => {
                await remove.mutateAsync(u.id)
                notificationService.success({ message: 'User deleted' })
              }}
            >
              <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Delete ${u.username}`} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Who can sign in, and what they can do."
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Add user
          </Button>
        }
      />
      <Card>
        <Table<AppUser> rowKey="id" columns={columns} dataSource={data} loading={isLoading} pagination={false} scroll={{ x: 700 }} />
      </Card>
      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <ResetPasswordModal user={resetFor} onClose={() => setResetFor(null)} />
    </div>
  )
}
