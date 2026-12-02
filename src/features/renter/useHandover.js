import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

const KEY = ['renter', 'escrow'];

export function useSimulations() {
  return useQuery({ queryKey: KEY, queryFn: () => apiFetch('/api/escrow-simulations') });
}

export function useStartSimulation() {
  const queryClient = useQueryClient();
  const keys = useRef(new Map());
  return useMutation({
    mutationFn: async (propertyId) => {
      // One key per intent: a retry after a lost response replays the same hold.
      if (!keys.current.has(propertyId)) keys.current.set(propertyId, crypto.randomUUID());
      const result = await apiSend('/api/escrow-simulations', {
        method: 'POST',
        headers: { 'Idempotency-Key': keys.current.get(propertyId) },
        body: { propertyId },
      });
      // The server recorded an outcome, so the next start is a new intent.
      keys.current.delete(propertyId);
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

function usePatchSimulation(step) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) =>
      apiSend(`/api/escrow-simulations/${encodeURIComponent(id)}/${step}`, { method: 'PATCH', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export const useSaveWalkthrough = () => usePatchSimulation('walkthrough');
export const useConfirmHandover = () => usePatchSimulation('handover');
