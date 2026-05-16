import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';

export function useInteractions() {
  const queryClient = useQueryClient();

  const like = useMutation({
    mutationFn: (game_id) => api.post('/api/interactions/like', { game_id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['likedGames'] }),
  });

  const dislike = useMutation({
    mutationFn: (game_id) => api.post('/api/interactions/dislike', { game_id }),
  });

  const impression = useMutation({
    mutationFn: ({ game_id, dwell_time }) =>
      api.post('/api/interactions/impression', { game_id, dwell_time }),
  });

  return { like, dislike, impression };
}
