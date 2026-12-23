import type { TaskSummaryItem } from '@/types/domain';
import { percentOf } from '@/utils/money';

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completionPercent: number;
}

export function isTaskOverdue(task: TaskSummaryItem, today: string): boolean {
  return task.status !== 'completed' && task.dueDate !== null && task.dueDate < today;
}

export function taskStats(tasks: readonly TaskSummaryItem[], today: string): TaskStats {
  const completed = tasks.filter((task) => task.status === 'completed').length;
  return {
    total: tasks.length,
    completed,
    pending: tasks.length - completed,
    overdue: tasks.filter((task) => isTaskOverdue(task, today)).length,
    completionPercent: percentOf(completed, tasks.length),
  };
}
