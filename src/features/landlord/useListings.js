import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

export function useMyListings() {
  return useQuery({
    queryKey: ['landlord', 'listings'],
    queryFn: () => apiFetch('/api/properties/mine?pageSize=50'),
  });
}

export function useMyListing(id) {
  return useQuery({
    queryKey: ['landlord', 'listing', id],
    queryFn: () => apiFetch(`/api/properties/mine/${encodeURIComponent(id)}`),
    enabled: Boolean(id),
  });
}

/**
 * Saves a draft, uploads its photos, then sends it for review. Progress is kept
 * between attempts so a retry never creates a second listing or photo.
 */
export function useSubmitListing() {
  const queryClient = useQueryClient();
  const progress = useRef({ id: null, uploaded: new Set() });
  const mutation = useMutation({
    mutationFn: async ({ id, values, photos, video = null, status }) => {
      const done = progress.current;
      const target = id ?? done.id;
      if (target) {
        done.id = target;
        await apiSend(`/api/properties/${encodeURIComponent(target)}`, { method: 'PATCH', body: values });
      } else {
        const created = await apiSend('/api/properties', {
          method: 'POST',
          body: { ...values, status: 'draft' },
        });
        done.id = created.id;
      }
      for (const file of photos) {
        if (done.uploaded.has(file)) continue;
        const body = new FormData();
        body.set('kind', 'photo');
        body.set('propertyId', done.id);
        body.set('file', file);
        await apiSend('/api/uploads', { method: 'POST', body });
        done.uploaded.add(file);
      }
      if (video && !done.uploaded.has(video)) {
        const body = new FormData();
        body.set('kind', 'video');
        body.set('propertyId', done.id);
        body.set('file', video);
        await apiSend('/api/uploads', { method: 'POST', body });
        done.uploaded.add(video);
      }
      await apiSend(`/api/properties/${encodeURIComponent(done.id)}`, {
        method: 'PATCH',
        body: { status },
      });
      return done.id;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['landlord'] }),
  });
  return { ...mutation, draftSaved: Boolean(progress.current.id) };
}
