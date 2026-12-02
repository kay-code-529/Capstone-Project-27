import { useMutation } from '@tanstack/react-query';
import { apiSend } from '../../api/csrf.js';

export function useAskLandlord() {
  return useMutation({
    mutationFn: ({ propertyId, message }) =>
      apiSend('/api/viewing-requests/questions', { method: 'POST', body: { propertyId, message } }),
  });
}
