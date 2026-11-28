import { useEffect } from 'react'
import { Col, Divider, Form, Input, Modal, Row, Select, Typography } from 'antd'
import { Currency } from '../../../shared/types/enums'
import type { Client, ClientInput } from '../../../shared/types/client'
import { InstituteSelect } from '../../../shared/components/form/RemoteSelect'
import CountrySelect from '../../../shared/components/form/CountrySelect'
import MetadataEditor from '../../../shared/components/form/MetadataEditor'
import { metadataToRows, rowsToMetadata } from '../../../shared/components/form/metadata'
import { notificationService } from '../../../shared/utils/notification'
import { emptyToNull } from '../../../shared/utils/format'
import { usePermissions } from '../../../shared/hooks/usePermissions'
import { useClientCredentials, useSaveClient } from '../api'

interface ClientFormModalProps {
  open: boolean
  onClose: () => void
  /** Pass a client to edit; omit to create. */
  client?: Client
  onSaved?: (client: Client) => void
}

const enumOptions = (e: Record<string, string>) => Object.values(e).map((v) => ({ value: v, label: v }))

export default function ClientFormModal({ open, onClose, client, onSaved }: ClientFormModalProps) {
  const [form] = Form.useForm()
  const save = useSaveClient()
  const { canViewSecrets } = usePermissions()
  const isEdit = !!client
  // Prefill existing portal credentials when an admin edits.
  const credentials = useClientCredentials(client?.id ?? NaN, open && isEdit && canViewSecrets && !!client?.hasPortalCredentials)

  useEffect(() => {
    if (!open) return
    form.resetFields()
    if (client) {
      form.setFieldsValue({
        ...client,
        metadataRows: metadataToRows(client.metadata),
      })
    }
  }, [open, client, form])

  useEffect(() => {
    if (credentials.data) {
      form.setFieldsValue({
        portalUsername: credentials.data.portalUsername,
        portalPassword: credentials.data.portalPassword,
      })
    }
  }, [credentials.data, form])

  const handleOk = async () => {
    const { metadataRows, ...values } = await form.validateFields()
    const data: Partial<ClientInput> = {
      ...emptyToNull(values),
      metadata: rowsToMetadata(metadataRows),
    }
    // Only send credentials the user actually typed, so an edit made before they
    // finished loading (or by a non-admin) can never wipe the saved ones.
    for (const field of ['portalUsername', 'portalPassword'] as const) {
      if (!canViewSecrets || !form.isFieldTouched(field)) delete data[field]
    }
    const saved = await save.mutateAsync({ id: client?.id, data })
    notificationService.success({ message: isEdit ? 'Client updated' : 'Client created' })
    onSaved?.(saved)
    onClose()
  }

  return (
    <Modal
      title={isEdit ? `Edit ${client?.name}` : 'New client'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={isEdit ? 'Save' : 'Create'}
      confirmLoading={save.isPending}
      width={640}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={{ currency: Currency.AUD }} requiredMark="optional">
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 100 }]}>
              <Input autoFocus placeholder="e.g. Ahsan" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="instituteId" label="Institute">
              <InstituteSelect initialOption={client?.institute} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="country" label="Country">
              <CountrySelect placeholder="Select country" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="currency"
              label="Default currency"
              tooltip="Used as the currency for new tasks of this client"
            >
              <Select allowClear options={enumOptions(Currency)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="phoneNumber"
              label="Phone"
              tooltip="International format with country code, e.g. +61412345678. Country must be set."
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
              <Input placeholder="+61412345678" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" plain>
          Student portal
        </Divider>
        <Row gutter={16}>
          <Col xs={24}>
            <Form.Item name="portalUrl" label="Portal URL">
              <Input placeholder="lms.example.edu" />
            </Form.Item>
          </Col>
          {canViewSecrets ? (
            <>
              <Col xs={24} sm={12}>
                <Form.Item name="portalUsername" label="Username">
                  <Input autoComplete="off" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="portalPassword" label="Password">
                  <Input.Password autoComplete="new-password" />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Stored encrypted. Only admins can see them.
                </Typography.Text>
              </Col>
            </>
          ) : (
            <Col xs={24}>
              <Typography.Text type="secondary">Only admins can view or change portal credentials.</Typography.Text>
            </Col>
          )}
        </Row>

        <Divider />
        <MetadataEditor />
      </Form>
    </Modal>
  )
}
