export enum TaskStatus {
  PENDING = 'pending', // not assigned to a worker yet
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  CANCELLED = 'cancelled',
}

/** Statuses that still need work (count towards due / overdue). */
export const OPEN_TASK_STATUSES = [
  TaskStatus.PENDING,
  TaskStatus.ASSIGNED,
  TaskStatus.IN_PROGRESS,
];
