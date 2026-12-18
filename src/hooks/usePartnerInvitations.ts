import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import {
  acceptPartnerInvitation,
  getInvitationPreview,
  listPartnerInvitations,
  revokePartnerInvitation,
  sendPartnerInvitation,
  type SendInvitationInput,
} from '@/services/invitationService';

export function usePartnerInvitations(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.partnerInvitations(weddingId),
    queryFn: () => listPartnerInvitations(weddingId),
  });
}

export function useSendPartnerInvitation(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendInvitationInput) => sendPartnerInvitation(input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.partnerInvitations(weddingId) }),
  });
}

export function useRevokePartnerInvitation(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => revokePartnerInvitation(invitationId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.partnerInvitations(weddingId) }),
  });
}

export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: queryKeys.invitationPreview(token),
    queryFn: () => getInvitationPreview(token),
    retry: false,
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => acceptPartnerInvitation(token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });
}
