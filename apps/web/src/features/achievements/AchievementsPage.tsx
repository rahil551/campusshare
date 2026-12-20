import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../../api/me';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { PlusIcon } from '../../components/icons';
import { useToast } from '../../toast';
import { ui } from '../../ui';
import { flatten, useAchievements, useReact } from './api';
import PostAchievementSheet from './PostAchievementSheet';
import SwipeDeck from './SwipeDeck';

export default function AchievementsPage() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const feed = useAchievements();
  const react = useReact();
  const toast = useToast();
  const [index, setIndex] = useState(0);
  const [posting, setPosting] = useState(false);

  const items = flatten(feed.data);
  const collegeName = me.data?.college.shortName ?? 'your college';
  const { fetchNextPage } = feed;

  return (
    <div className="mx-auto max-w-[420px]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {/* The signed-in student's own institute, never a fixed name. */}
          <p className="text-[13px] text-muted">{collegeName}</p>
          <h1 className={ui.title}>Achievements</h1>
        </div>
        <button
          type="button"
          onClick={() => setPosting(true)}
          aria-label="Post an achievement"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-ink/85 ${ui.focus}`}
        >
          <PlusIcon className="h-6 w-6" />
        </button>
      </div>

      <div className="mt-5">
        {feed.isPending ? (
          <div className={`h-[520px] !rounded-[28px] ${ui.skeleton}`} aria-busy="true" aria-label="Loading achievements" />
        ) : feed.isError ? (
          <LoadError message="Couldn't load achievements." onRetry={() => feed.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<PlusIcon className="h-6 w-6" />}
            title="No achievements yet."
            action={
              <button type="button" onClick={() => setPosting(true)} className={ui.primary}>
                Post an achievement
              </button>
            }
          >
            Be the first to post one.
          </EmptyState>
        ) : (
          <SwipeDeck
            items={items}
            index={index}
            onIndexChange={setIndex}
            hasMore={feed.hasNextPage}
            loadingMore={feed.isFetchingNextPage}
            loadMoreFailed={feed.isFetchNextPageError}
            loadMore={fetchNextPage}
            onReact={(id, kind, on) => react.mutate({ id, kind, on })}
            collegeName={collegeName}
          />
        )}
      </div>

      {me.data && (
        <PostAchievementSheet
          open={posting}
          onClose={() => setPosting(false)}
          me={me.data}
          onPosted={() => {
            setPosting(false);
            setIndex(0);
            toast('Posted.');
          }}
        />
      )}
    </div>
  );
}
