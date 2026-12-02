import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

/** The server scopes this list: admins see every report, others see their own. */
export function useReports() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: () => apiFetch('/api/reports?pageSize=50'),
  });
}

export function useSubmitReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, uploaded, ...report }) => {
      const evidence = [];
      if (file) {
        // A retry after a failed submission reuses the evidence already stored.
        if (uploaded.current?.file !== file) {
          const body = new FormData();
          body.set('kind', 'evidence');
          body.set('file', file);
          const { media } = await apiSend('/api/uploads', { method: 'POST', body });
          uploaded.current = { file, id: media.id };
        }
        evidence.push({ mediaId: uploaded.current.id, label: file.name });
      }
      return apiSend('/api/reports', { method: 'POST', body: { ...report, evidence } });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reports'] }),
  });
}
