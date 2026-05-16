import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../lib/axios';

export function useGames() {
  return useInfiniteQuery({
    queryKey: ['games'],
    queryFn: ({ pageParam = 1 }) =>
      api
        .get(`/api/recommendations?limit=10&page=${pageParam}`)
        .then((res) => res.data.data),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === 10 ? allPages.length + 1 : undefined,
  });
}
