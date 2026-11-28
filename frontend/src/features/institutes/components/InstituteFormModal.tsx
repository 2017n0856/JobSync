import { useEffect } from 'react'
import { Divider, Form, Input, Modal } from 'antd'
import type { Institute, InstituteInput } from '../../../shared/types/institute'
import CountrySelect from '../../../shared/components/form/CountrySelect'
import MetadataEditor from '../../../shared/components/form/MetadataEditor'
import { metadataToRows, rowsToMetadata } from '../../../shared/components/form/metadata'
import { notificationService } from '../../../shared/utils/notification'
import { emptyToNull } from '../../../shared/utils/format'
import { useSaveInstitute } from '../api'

interface InstituteFormModalProps {
  open: boolean
  onClose: () => void
  institute?: Institute
}

export default function InstituteFormModal({ open, onClose, institute }: InstituteFormModalProps) {
  const [form] = Form.useForm()
  const save = useSaveInstitute()
  const isEdit = !!institute

  useEffect(() => {
    if (!open) return
    form.resetFields()
    if (institute) form.setFieldsValue({ ...institute, metadataRows: metadataToRows(institute.metadata) })
  }, [open, institute, form])

  const handleOk = async () => {
    const { metadataRows, ...values } = await form.validateFields()
    const data: Partial<InstituteInput> = { ...emptyToNull(values), metadata: rowsToMetadata(metadataRows) }
    await save.mutateAsync({ id: institute?.id, data })
    notificationService.success({ message: isEdit ? 'Institute updated' : 'Institute created' })
    onClose()
  }

  return (
    <Modal
      title={isEdit ? `Edit ${institute?.name}` : 'New institute'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={isEdit ? 'Save' : 'Create'}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 255 }]}>
          <Input autoFocus placeholder="e.g. RMIT" />
        </Form.Item>
        <Form.Item name="country" label="Country">
          <CountrySelect placeholder="Select country" />
        </Form.Item>
        <Divider />
        <MetadataEditor />
      </Form>
    </Modal>
  )
}
