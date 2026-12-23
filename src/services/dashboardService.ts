import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { Activity, TaskSummaryItem } from '@/types/domain';

export async function listTaskSummaries(weddingId: string): Promise<TaskSummaryItem[]> {
  const { data, error } = await supabase
    .from('preparation_tasks')
    .select('id, title, status, due_date')
    .eq('wedding_id', weddingId);
  if (error) raise(error);
  return data.map((row) => ({ id: row.id, title: row.title, status: row.status, dueDate: row.due_date }));
}

export async function listRecentActivities(weddingId: string, limit: number): Promise<Activity[]> {
  const { data, error } = await supabase
    .from('activities')
    .select('id, actor_id, action, entity_type, summary, created_at')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) raise(error);
  return data.map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    entityType: row.entity_type,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}
