import { notification } from 'antd'

interface NotificationOptions {
  message: string
  description?: string
  duration?: number
}

const DEFAULT_DURATION = 3

export const notificationService = {
  success({ message, description, duration }: NotificationOptions) {
    notification.success({ message, description, duration: duration ?? DEFAULT_DURATION, placement: 'topRight' })
  },
  error({ message, description, duration }: NotificationOptions) {
    notification.error({ message, description, duration: duration ?? 5, placement: 'topRight' })
  },
  warning({ message, description, duration }: NotificationOptions) {
    notification.warning({ message, description, duration: duration ?? DEFAULT_DURATION, placement: 'topRight' })
  },
  info({ message, description, duration }: NotificationOptions) {
    notification.info({ message, description, duration: duration ?? DEFAULT_DURATION, placement: 'topRight' })
  },
}
