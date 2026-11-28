import { Task } from './entities/task.entity';

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Recompute the server-owned money fields from the stored amounts and rates.
 * - PKR values use the task's own frozen rates (old tasks keep old rates).
 * - When a rate is unknown (legacy/imported row), the stored PKR value is kept.
 * - Paid flags mean "fully settled".
 */
export function applyTaskMoney(t: Partial<Task>): Partial<Task> {
  const amount = Number(t.amount ?? 0);
  const received = Number(t.receivedAmount ?? 0);
  const budget = Number(t.workerBudget ?? 0);
  const workerPaid = Number(t.workerPaidAmount ?? 0);

  if (t.exchangeRate !== null && t.exchangeRate !== undefined) {
    t.amountPkr = round2(amount * Number(t.exchangeRate));
  }
  if (t.workerExchangeRate !== null && t.workerExchangeRate !== undefined) {
    t.workerBudgetPkr = round2(budget * Number(t.workerExchangeRate));
  }
  t.clientPaid = amount > 0 && received >= amount;
  t.workerPaid = !!t.workerId && budget > 0 && workerPaid >= budget;
  return t;
}
