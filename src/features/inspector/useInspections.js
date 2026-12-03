import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

export function useInspections() {
  return useQuery({
    queryKey: ['inspector', 'inspections'],
    queryFn: () => apiFetch('/api/inspections?pageSize=50'),
  });
}

export function useInspectionQueue() {
  return useQuery({
    queryKey: ['inspector', 'queue'],
    queryFn: () => apiFetch('/api/inspections/queue?pageSize=50'),
  });
}

export function useInspection(id) {
  return useQuery({
    queryKey: ['inspector', 'inspection', id],
    queryFn: () => apiFetch(`/api/inspections/${encodeURIComponent(id)}`),
  });
}

function useInspectionAction(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inspector'] }),
  });
}

export const useClaimInspection = () =>
  useInspectionAction((propertyId) =>
    apiSend('/api/inspections', { method: 'POST', body: { propertyId } }));

// Evidence files are uploaded first, then listed on the inspection. A retry
// after a failed approval reuses files that were already stored.
export const useCompleteInspection = (id) => {
  const uploaded = useRef(new Map()).current;
  return useInspectionAction(async ({ items, notes, landlordIdSeen, files = [] }) => {
    const evidence = [];
    for (const file of files) {
      if (!uploaded.has(file)) {
        const body = new FormData();
        body.set('kind', 'evidence');
        body.set('file', file);
        const { media } = await apiSend('/api/uploads', { method: 'POST', body });
        uploaded.set(file, media.id);
      }
      evidence.push({ mediaId: uploaded.get(file), label: file.name });
    }
    return apiSend(`/api/inspections/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      body: { items, notes, landlordIdSeen, evidence },
    });
  });
};

export const useRequestChanges = (id) =>
  useInspectionAction((reason) =>
    apiSend(`/api/inspections/${encodeURIComponent(id)}/request-changes`, {
      method: 'POST',
      body: { reason },
    }));
