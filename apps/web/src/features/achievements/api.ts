// TanStack Query hooks for the Achievements screens.
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { InfiniteData } from '@tanstack/react-query';
import { addReaction, createAchievement, listAchievements, removeReaction } from '../../api/achievements';
import type { Achievement, AchievementPage, NewAchievement, ReactionKind } from '../../types';
import { useToast } from '../../toast';

const FEED = ['achievements'] as const;
const REACT = ['achievements', 'react'] as const;

type Feed = InfiniteData<AchievementPage, string | null>;

// The feed, 20 at a time, newest first. Call fetchNextPage() for more.
export function useAchievements() {
  return useInfiniteQuery({
    queryKey: FEED,
    queryFn: ({ pageParam }) => listAchievements(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

// Every card in the order they were loaded.
export function flatten(feed: { pages: AchievementPage[] } | undefined): Achievement[] {
  return feed?.pages.flatMap((p) => p.items) ?? [];
}

function setReacted(feed: Feed | undefined, id: string, kind: ReactionKind, on: boolean): Feed | undefined {
  if (!feed) return feed;
  return {
    ...feed,
    pages: feed.pages.map((page) => ({
      ...page,
      items: page.items.map((a) => {
        if (a.id !== id || a.mine[kind] === on) return a;
        return {
          ...a,
          mine: { ...a.mine, [kind]: on },
          counts: { ...a.counts, [kind]: Math.max(0, a.counts[kind] + (on ? 1 : -1)) },
        };
      }),
    })),
  };
}

type ReactVars = { id: string; kind: ReactionKind; on: boolean };

// Optimistic: the pill and count change at once; if the request fails they go back
// and a short error shows. PUT to add and DELETE to remove, so a retry can't flip it.
export function useReact() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: REACT,
    mutationFn: ({ id, kind, on }: ReactVars) => (on ? addReaction(id, kind) : removeReaction(id, kind)),
    onMutate: async ({ id, kind, on }) => {
      await queryClient.cancelQueries({ queryKey: FEED, exact: true });
      queryClient.setQueryData<Feed>(FEED, (feed) => setReacted(feed, id, kind, on));
    },
    onError: (_error, { id, kind, on }) => {
      // Undo only this tap, so other taps made meanwhile stay.
      queryClient.setQueryData<Feed>(FEED, (feed) => setReacted(feed, id, kind, !on));
      toast("Couldn't save your reaction. Try again.", 'error');
    },
    onSettled: () => {
      // Refetch once the last of a quick run of taps is done, so a refetch
      // can't land in the middle and undo a tap that is still on its way.
      if (queryClient.isMutating({ mutationKey: REACT }) === 1) {
        return queryClient.invalidateQueries({ queryKey: FEED, exact: true });
      }
    },
  });
}

// After a successful post the new card goes first in the deck.
export function usePostAchievement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewAchievement) => createAchievement(input),
    onSuccess: (created) => {
      queryClient.setQueryData<Feed>(FEED, (feed) => {
        if (!feed || feed.pages.length === 0) return feed;
        const [first, ...rest] = feed.pages;
        return { ...feed, pages: [{ ...first, items: [created, ...first.items] }, ...rest] };
      });
    },
  });
}
