import { Button, Form, Input, Space, Typography } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'

/** Key/value editor for the `metadata` JSON column. Use inside a <Form> with name="metadataRows". */
export default function MetadataEditor({ name = 'metadataRows' }: { name?: string }) {
  return (
    <div>
      <Typography.Text strong>Additional information</Typography.Text>
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <div style={{ marginTop: 8 }}>
            {fields.map(({ key, name: field }) => (
              <Space key={key} align="baseline" style={{ display: 'flex', marginBottom: 4 }}>
                <Form.Item name={[field, 'key']} style={{ marginBottom: 0 }}>
                  <Input placeholder="Field (e.g. Address)" />
                </Form.Item>
                <Form.Item name={[field, 'value']} style={{ marginBottom: 0, flex: 1 }}>
                  <Input placeholder="Value" />
                </Form.Item>
                <MinusCircleOutlined onClick={() => remove(field)} />
              </Space>
            ))}
            <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => add({ key: '', value: '' })}>
              Add field
            </Button>
          </div>
        )}
      </Form.List>
    </div>
  )
}
