import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

export function useOverview() {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => apiFetch('/api/admin/overview'),
  });
}

/** Every moderation decision can change counts, reports and public listings. */
function useDecision(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(
        ['admin', 'reports', 'properties'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });
}

const post = (path, body) => apiSend(`/api/admin/${path}`, { method: 'POST', body });
const ref = encodeURIComponent;

export const useVerify = () => useDecision((id) => post(`properties/${ref(id)}/verify`, {}));
export const useReject = () =>
  useDecision(({ id, reason }) => post(`properties/${ref(id)}/reject`, { reason }));
export const useResolveDuplicate = () =>
  useDecision(({ id, decision, reason }) => post(`duplicates/${ref(id)}/resolve`, { decision, reason }));
export const useResolveHighRisk = () =>
  useDecision(({ id, reason }) => post(`high-risk/${ref(id)}/resolve`, { reason }));
export const useReportStatus = () =>
  useDecision(({ id, status, note }) =>
    apiSend(`/api/reports/${ref(id)}/status`, { method: 'PATCH', body: { status, ...(note ? { note } : {}) } }));
