export const queryKeys = {
  workspace: (userId: string) => ['workspace', userId] as const,
  weddingEvents: (weddingId: string) => ['wedding-events', weddingId] as const,
  partnerInvitations: (weddingId: string) => ['partner-invitations', weddingId] as const,
  invitationPreview: (token: string) => ['invitation-preview', token] as const,
};
