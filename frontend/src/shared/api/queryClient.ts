import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError, getErrorMessage } from '../utils/apiClient'
import { notificationService } from '../utils/notification'

const shouldNotify = (error: unknown) => !(error instanceof ApiError && error.status === 401)
// Pages show their own "not found" state for missing records.
const shouldNotifyQuery = (error: unknown) =>
  shouldNotify(error) && !(error instanceof ApiError && error.status === 404)

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (shouldNotifyQuery(error) && !query.meta?.silent) {
        notificationService.error({ message: 'Failed to load data', description: getErrorMessage(error) })
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (shouldNotify(error) && !mutation.meta?.silent) {
        notificationService.error({ message: 'Action failed', description: getErrorMessage(error) })
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      refetchOnWindowFocus: false,
    },
  },
})
