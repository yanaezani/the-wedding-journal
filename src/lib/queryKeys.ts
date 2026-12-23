export const queryKeys = {
  workspace: (userId: string) => ['workspace', userId] as const,
  weddingEvents: (weddingId: string) => ['wedding-events', weddingId] as const,
  partnerInvitations: (weddingId: string) => ['partner-invitations', weddingId] as const,
  invitationPreview: (token: string) => ['invitation-preview', token] as const,
  budgetCategories: (weddingId: string) => ['budget-categories', weddingId] as const,
  expenses: (weddingId: string) => ['expenses', weddingId] as const,
  savings: (weddingId: string) => ['savings', weddingId] as const,
  savingsTransactions: (weddingId: string) => ['savings-transactions', weddingId] as const,
  guests: (weddingId: string) => ['guests', weddingId] as const,
  taskSummaries: (weddingId: string) => ['task-summaries', weddingId] as const,
  activities: (weddingId: string) => ['activities', weddingId] as const,
};
