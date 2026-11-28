import { useEffect } from 'react'
import { Col, Divider, Form, Input, Modal, Row, Select, Switch, Typography } from 'antd'
import { Country, Currency } from '../../../shared/types/enums'
import type { Worker, WorkerInput } from '../../../shared/types/worker'
import CountrySelect from '../../../shared/components/form/CountrySelect'
import MetadataEditor from '../../../shared/components/form/MetadataEditor'
import { metadataToRows, rowsToMetadata } from '../../../shared/components/form/metadata'
import { notificationService } from '../../../shared/utils/notification'
import { emptyToNull } from '../../../shared/utils/format'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { useSaveWorker, useWorkerBankDetails } from '../api'

interface WorkerFormModalProps {
  open: boolean
  onClose: () => void
  worker?: Worker
  onSaved?: (worker: Worker) => void
}

const enumOptions = (e: Record<string, string>) => Object.values(e).map((v) => ({ value: v, label: v }))

export default function WorkerFormModal({ open, onClose, worker, onSaved }: WorkerFormModalProps) {
  const [form] = Form.useForm()
  const save = useSaveWorker()
  const { canViewSecrets } = usePermissions()
  const isEdit = !!worker
  const bank = useWorkerBankDetails(worker?.id ?? NaN, open && isEdit && canViewSecrets && !!worker?.hasBankDetails)

  useEffect(() => {
    if (!open) return
    form.resetFields()
    if (worker) form.setFieldsValue({ ...worker, metadataRows: metadataToRows(worker.metadata) })
  }, [open, worker, form])

  useEffect(() => {
    if (bank.data) form.setFieldsValue({ bankDetails: bank.data.bankDetails })
  }, [bank.data, form])

  const handleOk = async () => {
    const { metadataRows, ...values } = await form.validateFields()
    const data: Partial<WorkerInput> = {
      ...emptyToNull(values),
      domains: values.domains ?? [],
      specialties: values.specialties ?? [],
      isSelf: !!values.isSelf,
      metadata: rowsToMetadata(metadataRows),
    }
    // Only send bank details if typed, so they can't be wiped by accident.
    if (!canViewSecrets || !form.isFieldTouched('bankDetails')) delete data.bankDetails
    const saved = await save.mutateAsync({ id: worker?.id, data })
    notificationService.success({ message: isEdit ? 'Worker updated' : 'Worker created' })
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal
      title={isEdit ? `Edit ${worker?.name}` : 'New worker'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={isEdit ? 'Save' : 'Create'}
      confirmLoading={save.isPending}
      width={640}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ currency: Currency.PKR, country: Country.PAKISTAN, isSelf: false, domains: [], specialties: [] }}
        requiredMark="optional"
      >
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 100 }]}>
              <Input autoFocus placeholder="e.g. Shahzeb" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="qualification" label="Qualification">
              <Input placeholder="e.g. ACCA, PhD Finance" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="domains" label="Domains" tooltip="Type and press Enter">
              <Select mode="tags" placeholder="Accounting, Finance…" tokenSeparators={[',']} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="specialties" label="Specialties" tooltip="Type and press Enter">
              <Select mode="tags" placeholder="Audit, Excel…" tokenSeparators={[',']} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="country" label="Country">
              <CountrySelect placeholder="Select country" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="currency" label="Currency">
              <Select allowClear options={enumOptions(Currency)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="phoneNumber"
              label="Phone"
              tooltip="International format, e.g. +923001234567. Country must be set."
              dependencies={['country']}
              rules={[
                ({ getFieldValue }) => ({
                  validator: (_, v) =>
                    !v || getFieldValue('country')
                      ? Promise.resolve()
                      : Promise.reject(new Error('Select a country to add a phone number')),
                }),
              ]}
            >
              <Input placeholder="+923001234567" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="isSelf" label="In-house (me)" valuePropName="checked" tooltip='Work you do yourself ("Me" in the Excel sheet)'>
              <Switch />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" plain>
          Payment details
        </Divider>
        {canViewSecrets ? (
          <>
            <Form.Item name="bankDetails" label="Bank / wallet">
              <Input.TextArea rows={2} placeholder="e.g. Easypaisa 03001234567, Name" />
            </Form.Item>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Stored encrypted. Only admins can see it.
            </Typography.Text>
          </>
        ) : (
          <Typography.Text type="secondary">Only admins can view or change bank details.</Typography.Text>
        )}

        <Divider />
        <MetadataEditor />
      </Form>
    </Modal>
  )
}
