import type { PostAuthor } from '../../types';
import Avatar from '../../components/Avatar';
import { formatDate, timeAgo } from '../../format';
import { roleBadge } from './labels';

// Avatar, name, role badge and time.
export default function AuthorLine({
  author,
  at,
  editedAt = null,
  small = false,
}: {
  author: PostAuthor;
  at: string;
  editedAt?: string | null;
  small?: boolean;
}) {
  const badge = roleBadge(author.role);

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar name={author.name} size={small ? 'sm' : 'md'} />
      <div className="min-w-0 leading-tight">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
          <span className="font-bold wrap-anywhere">
            {author.name}
            {author.isYou && <span className="font-medium text-muted"> (you)</span>}
          </span>
          {badge && (
            <span className="rounded-full bg-emerald px-2 py-0.5 text-[12px] font-bold text-emerald-ink">{badge}</span>
          )}
        </p>
        <p className="text-[13px] text-muted">
          <time dateTime={at} title={formatDate(at)}>
            {timeAgo(at)}
          </time>
          {editedAt && (
            <span title={`Edited ${formatDate(editedAt)}`}> · edited</span>
          )}
        </p>
      </div>
    </div>
  );
}
