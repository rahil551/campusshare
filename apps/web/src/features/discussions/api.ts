// TanStack Query hooks for the discussion board. Every change refreshes all
// ['discussions'] queries, so the board and the open thread always agree.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReply,
  createThread,
  deleteReply,
  deleteThread,
  getThread,
  listThreads,
  listUpcomingSessions,
  setGoing,
  updateReply,
} from '../../api/discussions';
import type { ThreadFilters } from '../../api/discussions';
import type { NewThread, ThreadSummary } from '../../types';

const ALL = ['discussions'] as const;

export function useThreads(filters: ThreadFilters) {
  return useQuery({
    queryKey: ['discussions', 'list', filters],
    queryFn: () => listThreads(filters),
    placeholderData: keepPreviousData,
  });
}

export function useThread(id: string) {
  return useQuery({ queryKey: ['discussions', 'thread', id], queryFn: () => getThread(id) });
}

// refetchType 'all' also refreshes lists that aren't on screen (the board while you
// are on a thread), so going back never shows an out-of-date list.
function useRefreshAfter<T, R>(fn: (vars: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ALL, refetchType: 'all' }),
  });
}

export const useCreateThread = () => useRefreshAfter((input: NewThread) => createThread(input));

// A deleted thread leaves every saved list at once, so it can't be opened from the board
// in the moment before the lists finish refreshing. The refresh is not awaited: the
// caller's onSuccess (going back to the board) must run first, before the open thread
// refetches as "not found" and replaces the page.
export function useDeleteThread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteThread(id),
    onSuccess: (_void, id) => {
      queryClient.setQueriesData<ThreadSummary[]>({ queryKey: ['discussions', 'list'] }, (list) => list?.filter((t) => t.id !== id));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ALL, refetchType: 'all' });
    },
  });
}

export const useCreateReply = () => useRefreshAfter((v: { threadId: string; body: string }) => createReply(v.threadId, v.body));
export const useDeleteReply = () =>
  useRefreshAfter((v: { threadId: string; replyId: string }) => deleteReply(v.threadId, v.replyId));
export const useUpdateReply = () =>
  useRefreshAfter((v: { threadId: string; replyId: string; body: string }) => updateReply(v.threadId, v.replyId, v.body));

export function useUpcomingSessions() {
  return useQuery({ queryKey: ['discussions', 'sessions'], queryFn: listUpcomingSessions });
}

export const useSetGoing = () => useRefreshAfter((v: { threadId: string; on: boolean }) => setGoing(v.threadId, v.on));
