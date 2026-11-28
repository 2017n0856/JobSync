import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { safeRedirect } from '../redirect'
import { Form, Input, Button, Card, Typography } from 'antd'
import { UserOutlined, LockOutlined, EyeInvisibleOutlined, EyeTwoTone } from '@ant-design/icons'
import { useAuthStore } from '../../../app/store/authStore'
import { getApiUrl, API_ENDPOINTS } from '../../../shared/constants/api'
import { useAuthRedirect } from '../hooks/useAuthRedirect'
import { notificationService } from '../../../shared/utils/notification'

const { Title, Text } = Typography

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const login = useAuthStore((state) => state.login)
  const setRedirectUrl = useAuthStore((state) => state.setRedirectUrl)

  useAuthRedirect()

  useEffect(() => {
    const redirect = searchParams.get('redirect')
    if (redirect) {
      setRedirectUrl(redirect)
    }
  }, [searchParams, setRedirectUrl])

  const handleSubmit = async (values: { email: string; password: string }) => {
    setIsLoading(true)

    try {
      const response = await fetch(getApiUrl(API_ENDPOINTS.AUTH.LOGIN), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      })

      if (response.ok) {
        const data = await response.json()
        login(data.user, data.accessToken)
        // Go back to the page that sent us here (GuestRoute also handles this).
        navigate(safeRedirect(searchParams.get('redirect')), { replace: true })
      } else {
        const errorData = await response.json()
        notificationService.error({
          message: 'Login Failed',
          description: errorData.message || 'Please check your credentials and try again.'
        })
      }
    } catch {
      notificationService.error({
        message: 'Connection Error',
        description: 'An error occurred. Please check your connection and try again.'
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-page">
      <Card className="login-card">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ marginBottom: 8 }}>
            Welcome Back
          </Title>
          <Text type="secondary">
            Sign in to your JobSync account
          </Text>
        </div>

        <Form
          className="login-form"
          name="login"
          onFinish={(values: { email: string; password: string }) => handleSubmit(values)}
          autoComplete="off"
          layout="vertical"
        >
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Please input your email or username!' }
            ]}
          >
            <Input
              size="large"
              prefix={<UserOutlined />}
              placeholder="Email or username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Please input your password!' }]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined />}
              placeholder="Password"
              iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={isLoading}
              block
            >
              Sign In
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center' }}>
            <Text type="secondary">
              No account? Ask an admin to create one.
            </Text>
          </div>
        </Form>
      </Card>
    </div>
  )
} 