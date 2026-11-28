/**
 * SQL snippets for money aggregates over the `task` table (alias `t`).
 * Rates are each task's frozen rate; for legacy rows without one, fall back
 * to the stored PKR value / amount.
 */
export const CLIENT_RATE = `COALESCE(t.exchange_rate, CASE WHEN t.amount > 0 THEN t.amount_pkr / t.amount ELSE 0 END)`;
export const WORKER_RATE = `COALESCE(t.worker_exchange_rate, CASE WHEN t.worker_budget > 0 THEN t.worker_budget_pkr / t.worker_budget ELSE 0 END)`;

/** PKR received from the client so far */
export const RECEIVED_PKR = `(t.received_amount * ${CLIENT_RATE})`;
/** PKR still due from the client */
export const RECEIVABLE_PKR = `(GREATEST(t.amount - t.received_amount, 0) * ${CLIENT_RATE})`;
/** PKR paid to the worker so far */
export const WORKER_PAID_PKR = `(t.worker_paid_amount * ${WORKER_RATE})`;
/** PKR still owed to the worker */
export const PAYABLE_PKR = `(GREATEST(t.worker_budget - t.worker_paid_amount, 0) * ${WORKER_RATE})`;
