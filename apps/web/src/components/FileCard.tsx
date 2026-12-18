import { Link } from 'react-router';
import type { FileItem } from '../types';
import { formatDate, formatSize } from '../format';
import { fileKind, subjectTone } from '../styles';
import { isRestricted } from '../audience';
import { ui } from '../ui';
import VisibilityChip from './VisibilityChip';
import Avatar from './Avatar';

type CardFile = Pick<
  FileItem,
  | 'id'
  | 'title'
  | 'subject'
  | 'courseCode'
  | 'year'
  | 'ownerName'
  | 'sizeBytes'
  | 'createdAt'
  | 'originalName'
  | 'visibility'
  | 'audience'
>;

// One file in a grid. `preview` draws it without a link (used on the Upload page).
export default function FileCard({ file, preview = false }: { file: CardFile; preview?: boolean }) {
  const tone = subjectTone(file.subject);
  const body = (
    <>
      <div
        className={`flex items-center justify-between gap-3 border-b-[1.5px] border-ink px-4 py-3 ${tone.bg} ${tone.text}`}
      >
        <span className={`truncate rounded-full px-2.5 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>
          {file.subject}
        </span>
        <span className="text-xs font-extrabold tracking-wider">{fileKind(file)}</span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[13px] font-bold text-muted">
          {file.courseCode} · {file.year}
        </p>
        <h2 className="mt-1 text-lg leading-snug font-extrabold break-words">{file.title}</h2>
        {(preview || isRestricted(file.audience)) && (
          <p className="mt-3">
            <VisibilityChip access={file} />
          </p>
        )}
        <div className="mt-auto flex items-center gap-2.5 pt-5">
          <Avatar name={file.ownerName} size="sm" />
          <p className="min-w-0 text-[13px] leading-tight">
            <span className="block truncate font-bold">{file.ownerName}</span>
            <span className="text-muted">
              {file.sizeBytes > 0 && `${formatSize(file.sizeBytes)} · `}
              {formatDate(file.createdAt)}
            </span>
          </p>
        </div>
      </div>
    </>
  );

  const frame = 'flex h-full flex-col overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white';

  if (preview) return <div className={frame}>{body}</div>;

  return (
    <Link
      to={`/files/${file.id}`}
      className={`${frame} transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${ui.focus}`}
    >
      {body}
    </Link>
  );
}
