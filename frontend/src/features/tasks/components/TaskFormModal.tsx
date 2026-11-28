import { useEffect } from 'react'
import { Button, Col, DatePicker, Divider, Form, Input, InputNumber, Modal, Row, Select, Space, TimePicker, Typography } from 'antd'
import dayjs from 'dayjs'
import { TASK_STATUS_LABELS, TaskStatus } from '../../../shared/types/enums'
import type { Task, TaskInput } from '../../../shared/types/task'
import { ClientSelect, WorkerSelect } from '../../../shared/components/form/RemoteSelect'
import MetadataEditor from '../../../shared/components/form/MetadataEditor'
import { metadataToRows, rowsToMetadata } from '../../../shared/components/form/metadata'
import { notificationService } from '../../../shared/utils/notification'
import { useSaveTask } from '../api'
import { useTaskTypes } from '../../settings/api'
import { useClient } from '../../clients/api'
import { useWorker } from '../../workers/api'

interface TaskFormModalProps {
  open: boolean
  onClose: () => void
  /** Edit this task. */
  task?: Task
  /** Prefill a new task (e.g. "Duplicate"). Ignored when `task` is set. */
  template?: Partial<Task>
  onSaved?: (task: Task) => void
}

const DATE = 'YYYY-MM-DD'

/** API task -> form values */
function toFormValues(t: Partial<Task>) {
  return {
    name: t.name,
    taskType: t.taskType,
    status: t.status,
    clientId: t.clientId ?? t.client?.id,
    workerId: t.workerId ?? t.worker?.id,
    deadlineDate: t.deadlineDate ? dayjs(t.deadlineDate) : null,
    deadlineTime: t.deadlineTime ? dayjs(t.deadlineTime, ['HH:mm:ss', 'HH:mm']) : null,
    submittedOnDate: t.submittedOnDate ? dayjs(t.submittedOnDate) : null,
    amount: t.amount || null,
    receivedAmount: t.receivedAmount || null,
    workerBudget: t.workerBudget || null,
    workerPaidAmount: t.workerPaidAmount || null,
    description: t.description,
    metadataRows: metadataToRows(t.metadata),
  }
}

type FormValues = ReturnType<typeof toFormValues>

/** Form values -> API payload. Empty money fields mean 0 ("nothing received / paid yet"). */
function toPayload(v: FormValues): Partial<TaskInput> {
  return {
    name: v.name?.trim(),
    taskType: v.taskType,
    status: v.status || undefined,
    clientId: v.clientId ?? null,
    workerId: v.workerId ?? null,
    deadlineDate: v.deadlineDate ? v.deadlineDate.format(DATE) : null,
    deadlineTime: v.deadlineTime ? v.deadlineTime.format('HH:mm') : null,
    submittedOnDate: v.submittedOnDate ? v.submittedOnDate.format(DATE) : null,
    amount: v.amount ?? 0,
    receivedAmount: v.receivedAmount ?? 0,
    workerBudget: v.workerId ? v.workerBudget ?? 0 : 0,
    workerPaidAmount: v.workerId ? v.workerPaidAmount ?? 0 : 0,
    description: v.description?.trim() || null,
    metadata: rowsToMetadata(v.metadataRows),
  }
}

const money = { min: 0, precision: 2, style: { width: '100%' } } as const

/** "Received" can't be more than what's charged (catches typos). */
const notMoreThan = (otherField: string, label: string) =>
  ({ getFieldValue }: { getFieldValue: (name: string) => unknown }) => ({
    validator: (_: unknown, value: number | null) => {
      const max = Number(getFieldValue(otherField) ?? 0)
      return !value || value <= max ? Promise.resolve() : Promise.reject(new Error(`More than the ${label}`))
    },
  })

export default function TaskFormModal({ open, onClose, task, template, onSaved }: TaskFormModalProps) {
  const [form] = Form.useForm()
  const save = useSaveTask()
  const isEdit = !!task
  const taskTypes = useTaskTypes()

  // Currency comes from the client / worker; amounts are typed in that currency.
  // An existing task keeps the currency it was created with unless its client/worker changes.
  const clientId: number | undefined = Form.useWatch('clientId', form)
  const workerId: number | undefined = Form.useWatch('workerId', form)
  const { data: client } = useClient(clientId ?? NaN)
  const { data: worker } = useWorker(workerId ?? NaN)
  const clientCurrency =
    (isEdit && clientId === task?.clientId ? task?.currency : client?.currency) ?? (clientId ? 'PKR' : undefined)
  const workerCurrency =
    (isEdit && workerId === task?.workerId ? task?.workerCurrency : worker?.currency) ?? (workerId ? 'PKR' : undefined)

  const typeOptions = (() => {
    const types = [...taskTypes]
    const current = task?.taskType ?? template?.taskType
    if (current && !types.includes(current)) types.unshift(current) // type removed from Settings later
    return types.map((v) => ({ value: v, label: v }))
  })()

  useEffect(() => {
    if (!open) return
    form.resetFields()
    const source = task ?? template
    if (source) form.setFieldsValue(toFormValues(source))
  }, [open, task, template, form])

  const submit = async (addAnother: boolean) => {
    const values = await form.validateFields()
    const saved = await save.mutateAsync({ id: task?.id, data: toPayload(values) })
    notificationService.success({ message: isEdit ? 'Task updated' : 'Task created', description: saved.name })
    onSaved?.(saved)
    if (addAnother) {
      // Keep client and type for quick entry of the next task.
      const keep = form.getFieldsValue(['clientId', 'taskType'])
      form.resetFields()
      form.setFieldsValue(keep)
    } else {
      onClose()
    }
  }

  const currencyTag = (cur?: string | null) => (cur ? <span style={{ fontSize: 12, color: '#595959' }}>{cur}</span> : '—')

  return (
    <Modal
      title={isEdit ? 'Edit task' : template?.name ? 'Duplicate task' : 'New task'}
      open={open}
      onCancel={onClose}
      width={760}
      destroyOnHidden
      footer={
        <Space>
          <Button onClick={onClose}>Cancel</Button>
          {!isEdit && (
            <Button onClick={() => submit(true)} loading={save.isPending}>
              Save &amp; add another
            </Button>
          )}
          <Button type="primary" onClick={() => submit(false)} loading={save.isPending}>
            {isEdit ? 'Save' : 'Create'}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" requiredMark="optional" initialValues={{ taskType: 'Assignment' }}>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="clientId" label="Client" rules={[{ required: true, message: 'Select a client' }]}>
              <ClientSelect initialOption={task?.client ?? template?.client} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="taskType" label="Type" rules={[{ required: true }]}>
              <Select showSearch options={typeOptions} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="name" label="Task" rules={[{ required: true, min: 2, max: 255 }]}>
              <Input placeholder="e.g. Quiz Leading Innovation and Change" />
            </Form.Item>
          </Col>
          <Col xs={12} sm={8}>
            <Form.Item name="deadlineDate" label="Deadline">
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
          </Col>
          <Col xs={12} sm={8}>
            <Form.Item name="deadlineTime" label="Time" tooltip="Defaults to 23:59">
              <TimePicker style={{ width: '100%' }} format="HH:mm" minuteStep={5} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item
              name="status"
              label="Status"
              tooltip={isEdit ? undefined : 'Leave empty: "Assigned" if a worker is set, otherwise "Not assigned"'}
            >
              <Select
                allowClear
                placeholder="Automatic"
                options={Object.values(TaskStatus).map((v) => ({ value: v, label: TASK_STATUS_LABELS[v] }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" plain>
          Client{clientCurrency ? ` · ${clientCurrency}` : ''}
        </Divider>
        <Row gutter={16}>
          <Col xs={12}>
            <Form.Item name="amount" label="Charge">
              <InputNumber {...money} placeholder="0" addonAfter={currencyTag(clientCurrency)} disabled={!clientId} />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="receivedAmount"
              label="Received"
              tooltip="How much the client has paid so far. Leave empty if nothing yet."
              dependencies={['amount']}
              rules={[notMoreThan('amount', 'charge')]}
            >
              <InputNumber {...money} placeholder="Nothing yet" addonAfter={currencyTag(clientCurrency)} disabled={!clientId} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" plain>
          Worker{workerCurrency ? ` · ${workerCurrency}` : ''}
        </Divider>
        <Row gutter={16}>
          <Col xs={24} sm={10}>
            <Form.Item name="workerId" label="Worker">
              <WorkerSelect initialOption={task?.worker ?? template?.worker} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={7}>
            <Form.Item name="workerBudget" label="Budget">
              <InputNumber {...money} placeholder="0" addonAfter={currencyTag(workerCurrency)} disabled={!workerId} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={7}>
            <Form.Item
              name="workerPaidAmount"
              label="Paid"
              tooltip="How much the worker has been paid so far. Leave empty if nothing yet."
              dependencies={['workerBudget']}
              rules={[notMoreThan('workerBudget', 'budget')]}
            >
              <InputNumber {...money} placeholder="Nothing yet" addonAfter={currencyTag(workerCurrency)} disabled={!workerId} />
            </Form.Item>
          </Col>
        </Row>
        {!isEdit && (
          <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: -8 }}>
            The exchange rate to PKR is taken when the task is saved and stays with this task.
          </Typography.Paragraph>
        )}

        <Divider orientation="left" plain>
          More
        </Divider>
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Form.Item name="submittedOnDate" label="Submitted on" tooltip="Setting this marks the task as submitted">
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={16}>
            <Form.Item name="description" label="Notes">
              <Input.TextArea rows={2} />
            </Form.Item>
          </Col>
        </Row>
        <MetadataEditor />
      </Form>
    </Modal>
  )
}
