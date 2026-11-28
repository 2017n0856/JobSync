import { AsyncLocalStorage } from 'async_hooks';

/** Per-request data that code without access to `req` needs (e.g. the audit log). */
export interface RequestContext {
  userId?: number;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

/** Express middleware: start an empty context for every request. */
export function requestContextMiddleware(_req: unknown, _res: unknown, next: () => void) {
  requestContext.run({}, next);
}

export const currentUserId = (): number | undefined => requestContext.getStore()?.userId;
