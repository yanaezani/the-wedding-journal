import { describe, expect, it } from 'vitest';
import { makeTask } from '@/test/fixtures';
import { isTaskOverdue, taskStats } from '@/utils/tasks';

const today = '2026-06-15';

describe('tasks', () => {
  it('flags unfinished tasks past their due date only', () => {
    expect(isTaskOverdue(makeTask({ dueDate: '2026-06-14' }), today)).toBe(true);
    expect(isTaskOverdue(makeTask({ dueDate: '2026-06-15' }), today)).toBe(false);
    expect(isTaskOverdue(makeTask({ dueDate: '2026-06-01', status: 'completed' }), today)).toBe(false);
    expect(isTaskOverdue(makeTask({ dueDate: null }), today)).toBe(false);
  });

  it('summarises completion', () => {
    expect(
      taskStats(
        [
          makeTask({ status: 'completed' }),
          makeTask({ status: 'in_progress', dueDate: '2026-01-01' }),
          makeTask({ status: 'not_started' }),
          makeTask({ status: 'completed' }),
        ],
        today,
      ),
    ).toEqual({ total: 4, completed: 2, pending: 2, overdue: 1, completionPercent: 50 });
  });
});
