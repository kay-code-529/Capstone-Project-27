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

export const useCompleteInspection = (id) =>
  useInspectionAction(({ items, notes }) =>
    apiSend(`/api/inspections/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      body: { items, notes },
    }));

export const useRequestChanges = (id) =>
  useInspectionAction((reason) =>
    apiSend(`/api/inspections/${encodeURIComponent(id)}/request-changes`, {
      method: 'POST',
      body: { reason },
    }));
